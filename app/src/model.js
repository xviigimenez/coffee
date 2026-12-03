// The rules of Coffeen, as plain functions: no screens, no storage. Each one
// takes data and returns new data, so they are easy to test (model.test.js).
//
// The data (version 1):
//   roasts    [{ id, name, roaster, tagIds, color, archived, createdAt }]
//   tags      [{ id, name }]
//   brews     [{ id, methodId, roastId, coffeeG, waterG, rating, note, brewedAt, createdAt, updatedAt }]
//   settings  { ownedMethods: [method ids] }
// Times are ISO strings. The ratio is never stored: it is always worked out
// from the grams, so it can't disagree with them.

import { METHOD_IDS, methodById } from './data/methods.js'

export const VERDICTS = ['', 'Bury it', 'Drinkable', 'Fine', 'Worth waking for', 'Take it to the grave']

export const emptyData = () => ({
  roasts: [],
  tags: [],
  brews: [],
  settings: { ownedMethods: [...METHOD_IDS] },
})

export const newId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

/** Water per gram of coffee, to one decimal (250 g / 15 g → 16.7). Null when it can't be worked out. */
export function ratio(coffeeG, waterG) {
  if (!(coffeeG > 0) || !(waterG > 0)) return null
  return Math.round((waterG / coffeeG) * 10) / 10
}

/** "1:16.7", or "1:–" when there is no ratio. */
export function formatRatio(coffeeG, waterG) {
  const r = ratio(coffeeG, waterG)
  return r === null ? '1:–' : `1:${r}`
}

/** Grams as typed: "15", "15.5" or "15,5" → 15.5; anything else → null. */
export function parseGrams(text) {
  const n = Number(String(text).trim().replace(',', '.'))
  return Number.isFinite(n) && n > 0 && n <= 5000 ? Math.round(n * 10) / 10 : null
}

const byNewest = (a, b) => (a.brewedAt < b.brewedAt ? 1 : a.brewedAt > b.brewedAt ? -1 : 0)

/**
 * What the Log screen fills in when a method is picked: the grams and roast
 * of the last brew with that method, or the method's starting grams.
 */
export function prefill(methodId, brews, roasts = []) {
  const usable = new Set(roasts.filter((r) => !r.archived).map((r) => r.id))
  const last = [...brews].sort(byNewest).find((b) => b.methodId === methodId)
  if (last) {
    return {
      coffeeG: last.coffeeG,
      waterG: last.waterG,
      roastId: usable.has(last.roastId) ? last.roastId : null,
    }
  }
  const start = methodById(methodId)?.start ?? { coffeeG: 15, waterG: 250 }
  return { ...start, roastId: null }
}

/** Roasts that are not archived, the most recently brewed first, then the newest. */
export function roastsByRecent(roasts, brews) {
  const lastUse = new Map()
  for (const b of brews) {
    if (!lastUse.has(b.roastId) || lastUse.get(b.roastId) < b.brewedAt) lastUse.set(b.roastId, b.brewedAt)
  }
  const key = (r) => lastUse.get(r.id) ?? r.createdAt ?? ''
  return roasts.filter((r) => !r.archived).sort((a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : 0))
}

/** The last method used, for the first screen of the day; null before the first brew. */
export function lastMethod(brews, ownedMethods = METHOD_IDS) {
  const last = [...brews].sort(byNewest).find((b) => ownedMethods.includes(b.methodId))
  return last?.methodId ?? null
}

// Written out here rather than with toLocaleDateString, whose punctuation
// differs between browsers ("Monday 1 December" vs "Monday, 1 December").
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// Local calendar day of an ISO time, as "2026-12-03".
const dayKey = (iso) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Brews grouped by day, newest first: [{ key, label, brews }]. Labels:
 * "Today", "Yesterday", then "Monday 1 December" (with the year when it isn't this year).
 */
export function groupByDay(brews, now = new Date()) {
  const today = dayKey(now.toISOString())
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12).toISOString())
  const groups = []
  for (const brew of [...brews].sort(byNewest)) {
    const key = dayKey(brew.brewedAt)
    let group = groups[groups.length - 1]
    if (!group || group.key !== key) {
      const d = new Date(brew.brewedAt)
      const label =
        key === today
          ? 'Today'
          : key === yesterday
            ? 'Yesterday'
            : `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` +
              (d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : '')
      group = { key, label, brews: [] }
      groups.push(group)
    }
    group.brews.push(brew)
  }
  return groups
}

/** Brews in the last seven days (today included). */
export function brewsThisWeek(brews, now = new Date()) {
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  return brews.filter((b) => new Date(b.brewedAt).getTime() >= since).length
}

/** What is missing before a brew can be saved: a list of plain sentences (empty when fine). */
export function brewProblems({ methodId, roastId, coffeeG, waterG, rating }, roasts) {
  const problems = []
  if (!METHOD_IDS.includes(methodId)) problems.push('Pick a method.')
  if (!roasts.some((r) => r.id === roastId)) problems.push('Pick a roast.')
  if (!(coffeeG > 0)) problems.push('How much coffee?')
  if (!(waterG > 0)) problems.push('How much water?')
  if (!(rating >= 1 && rating <= 5)) problems.push('Give it a verdict.')
  return problems
}

/** Adds a brew. `fields` is what the Log screen collected. */
export function addBrew(data, fields, now = new Date()) {
  const at = now.toISOString()
  const brew = {
    id: newId(),
    methodId: fields.methodId,
    roastId: fields.roastId,
    coffeeG: fields.coffeeG,
    waterG: fields.waterG,
    rating: fields.rating,
    note: (fields.note ?? '').trim(),
    brewedAt: fields.brewedAt ?? at,
    createdAt: at,
    updatedAt: at,
  }
  return { data: { ...data, brews: [...data.brews, brew] }, brew }
}

/** Adds a roast. Returns { data, roast }. */
export function addRoast(data, { name, roaster, tagIds = [], color }, now = new Date()) {
  const roast = {
    id: newId(),
    name: name.trim(),
    roaster: (roaster ?? '').trim(),
    tagIds: [...new Set(tagIds)],
    color,
    archived: false,
    createdAt: now.toISOString(),
  }
  return { data: { ...data, roasts: [...data.roasts, roast] }, roast }
}

/** Changes a roast's name, roaster, notes or colour. */
export function updateRoast(data, roastId, { name, roaster, tagIds, color }) {
  return {
    ...data,
    roasts: data.roasts.map((r) =>
      r.id === roastId
        ? { ...r, name: name.trim(), roaster: (roaster ?? '').trim(), tagIds: [...new Set(tagIds)], color }
        : r,
    ),
  }
}

/** What is missing before a roast can be saved. */
export function roastProblems({ name }) {
  return name?.trim() ? [] : ['Give the roast a name.']
}

/**
 * Adds a tasting note, or finds the one with the same name (ignoring case and
 * spaces at the ends). Returns { data, tag }; tag is null for an empty name.
 */
export function addTag(data, name) {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (!clean) return { data, tag: null }
  const found = data.tags.find((t) => t.name.toLowerCase() === clean.toLowerCase())
  if (found) return { data, tag: found }
  const tag = { id: newId(), name: clean.toLowerCase() }
  return { data: { ...data, tags: [...data.tags, tag] }, tag }
}

/**
 * Removes a roast. A roast with brews is archived instead (hidden from Log,
 * kept in the history), so no brew loses its roast.
 */
export function removeRoast(data, roastId) {
  const used = data.brews.some((b) => b.roastId === roastId)
  return {
    ...data,
    roasts: used
      ? data.roasts.map((r) => (r.id === roastId ? { ...r, archived: true } : r))
      : data.roasts.filter((r) => r.id !== roastId),
  }
}
