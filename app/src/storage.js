// Saves and loads Coffeen's data on the device, in the browser's localStorage.
// Everything goes through this file, so another kind of storage later only
// changes this file. Adapted from Nextodo's storage.js.
//
// Nothing here ever throws: a browser can refuse storage at any moment (full,
// blocked, private window), and the app must keep working and say so.

import { DATA_VERSION, normalizeData } from './backup.js'
import { emptyData } from './model.js'

const KEY = 'coffeen.v1'
const UNREADABLE = 'coffeen.unreadable.' // copies of saved data that could not be read

/**
 * Loads the saved data. Returns { data, problem }: problem is null,
 * 'unreadable' (a copy is kept aside, never overwritten) or 'unavailable'
 * (the browser blocks storage).
 */
export function loadData(storage = globalThis.localStorage) {
  let raw
  try {
    raw = storage.getItem(KEY)
  } catch {
    return { data: emptyData(), problem: 'unavailable' }
  }
  if (raw === null) return { data: emptyData(), problem: null } // first launch
  try {
    const data = normalizeData(JSON.parse(raw))
    if (data) return { data, problem: null }
  } catch {
    // falls through: unreadable
  }
  // Keep the unreadable data under another key before the app saves over it.
  try {
    storage.setItem(UNREADABLE + Date.now(), raw)
  } catch {
    // No room even for the copy: nothing more can be done here.
  }
  return { data: emptyData(), problem: 'unreadable' }
}

/** Saves the data. Returns false when the browser refused (storage full or blocked). */
export function saveData(data, storage = globalThis.localStorage) {
  const { roasts, tags, brews, settings } = data
  try {
    storage.setItem(KEY, JSON.stringify({ version: DATA_VERSION, roasts, tags, brews, settings }))
    return true
  } catch {
    return false
  }
}

/** Copies of saved data that could not be read, newest first: [{ at, text }]. */
export function unreadableCopies(storage = globalThis.localStorage) {
  try {
    return Object.keys(storage)
      .filter((k) => k.startsWith(UNREADABLE))
      .map((k) => ({ at: Number(k.slice(UNREADABLE.length)), text: storage.getItem(k) }))
      .sort((a, b) => b.at - a.at)
  } catch {
    return []
  }
}

// Asks the browser not to clear Coffeen's storage when space runs low.
// Chrome decides on its own (installed apps usually get it). Firefox would
// show a question, so it isn't asked there.
export async function protectStorage() {
  if (!navigator.storage?.persist || /firefox/i.test(navigator.userAgent)) return 'unsupported'
  try {
    if (await navigator.storage.persisted()) return 'protected'
    return (await navigator.storage.persist()) ? 'protected' : 'unprotected'
  } catch {
    return 'unsupported'
  }
}

// Small yes/no memories, such as "the install notice was dismissed".
export function loadFlag(name) {
  try {
    return localStorage.getItem(`coffeen.flag.${name}`) === '1'
  } catch {
    return false
  }
}

export function saveFlag(name) {
  try {
    localStorage.setItem(`coffeen.flag.${name}`, '1')
  } catch {
    // Not saved: the notice shows again next time, which is harmless.
  }
}
