// Checking saved data, and the JSON backup.
//
// normalizeData() is the one gate every piece of data goes through, whether
// it comes from the browser's storage or from a backup file: it keeps only
// entries that make sense and fills in what is missing. It never throws.
//
// The backup is plain JSON, so it can be read by a person and, later, by the
// Anytype integration:
//   { "app": "coffeen", "version": 1, "exportedAt": "…", "roasts": […], "tags": […], "brews": […], "settings": {…} }

import { METHOD_IDS } from './data/methods.js'
import { COLOR_IDS } from './data/palette.js'

export const DATA_VERSION = 1

const isText = (v) => typeof v === 'string'
const isTime = (v) => isText(v) && !Number.isNaN(Date.parse(v))
const isGrams = (v) => typeof v === 'number' && v > 0 && v <= 5000

/** Returns { roasts, tags, brews, settings } with only valid entries, or null when it isn't Coffeen data. */
export function normalizeData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (raw.version !== undefined && raw.version > DATA_VERSION) return null // from a newer app: don't guess
  if (!Array.isArray(raw.roasts) || !Array.isArray(raw.brews)) return null

  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .filter((t) => t && isText(t.id) && isText(t.name) && t.name.trim())
    .map((t) => ({ id: t.id, name: t.name.trim() }))
  const tagIds = new Set(tags.map((t) => t.id))

  const roasts = raw.roasts
    .filter((r) => r && isText(r.id) && isText(r.name) && r.name.trim())
    .map((r) => ({
      id: r.id,
      name: r.name.trim(),
      roaster: isText(r.roaster) ? r.roaster.trim() : '',
      tagIds: Array.isArray(r.tagIds) ? r.tagIds.filter((id) => tagIds.has(id)) : [],
      color: COLOR_IDS.includes(r.color) ? r.color : 'orange',
      archived: r.archived === true,
      createdAt: isTime(r.createdAt) ? r.createdAt : new Date(0).toISOString(),
    }))
  const roastIds = new Set(roasts.map((r) => r.id))

  const brews = raw.brews
    .filter(
      (b) =>
        b && isText(b.id) && METHOD_IDS.includes(b.methodId) && roastIds.has(b.roastId) &&
        isGrams(b.coffeeG) && isGrams(b.waterG) && Number.isInteger(b.rating) && b.rating >= 1 && b.rating <= 5 &&
        isTime(b.brewedAt),
    )
    .map((b) => ({
      id: b.id,
      methodId: b.methodId,
      roastId: b.roastId,
      coffeeG: b.coffeeG,
      waterG: b.waterG,
      rating: b.rating,
      note: isText(b.note) ? b.note : '',
      brewedAt: b.brewedAt,
      createdAt: isTime(b.createdAt) ? b.createdAt : b.brewedAt,
      updatedAt: isTime(b.updatedAt) ? b.updatedAt : b.brewedAt,
    }))

  const owned = Array.isArray(raw.settings?.ownedMethods)
    ? raw.settings.ownedMethods.filter((id) => METHOD_IDS.includes(id))
    : []
  return { roasts, tags, brews, settings: { ownedMethods: owned.length ? owned : [...METHOD_IDS] } }
}

/** The backup file's text. */
export function exportBackup(data, now = new Date()) {
  const { roasts, tags, brews, settings } = data
  return JSON.stringify(
    { app: 'coffeen', version: DATA_VERSION, exportedAt: now.toISOString(), roasts, tags, brews, settings },
    null,
    2,
  )
}

/** Reads a backup's text. Returns { data } or { error } with a sentence for the person. */
export function parseBackup(text) {
  let raw
  try {
    raw = JSON.parse(text)
  } catch {
    return { error: 'This is not a Coffeen backup (it is not JSON).' }
  }
  if (raw?.app !== 'coffeen') return { error: 'This is not a Coffeen backup.' }
  if (raw.version > DATA_VERSION) return { error: 'This backup comes from a newer Coffeen. Update the app first.' }
  const data = normalizeData(raw)
  return data ? { data } : { error: 'This backup could not be read.' }
}
