import { describe, expect, it } from 'vitest'
import { exportBackup, normalizeData, parseBackup } from './backup.js'
import { emptyData } from './model.js'
import { loadData, saveData, unreadableCopies } from './storage.js'

// A stand-in for localStorage: stored items are its own keys, as in the
// browser, and the methods are hidden from Object.keys.
function memory(initial = {}) {
  const store = { ...initial }
  Object.defineProperties(store, {
    getItem: { value: (k) => (Object.hasOwn(store, k) ? store[k] : null) },
    setItem: { value: (k, v) => { store[k] = String(v) } },
  })
  return store
}

const sample = {
  roasts: [{ id: 'r1', name: 'Guji Natural', roaster: 'Little Kiln', tagIds: ['t1'], color: 'violet', archived: false, createdAt: '2026-12-01T10:00:00.000Z' }],
  tags: [{ id: 't1', name: 'blueberry' }],
  brews: [{ id: 'b1', methodId: 'french-press', roastId: 'r1', coffeeG: 30, waterG: 500, rating: 5, note: 'Blueberry, for real.', brewedAt: '2026-12-02T10:55:00.000Z', createdAt: '2026-12-02T10:56:00.000Z', updatedAt: '2026-12-02T10:56:00.000Z' }],
  settings: { ownedMethods: ['v60', 'french-press'] },
}

describe('storage', () => {
  it('starts empty on the first launch', () => {
    expect(loadData(memory())).toEqual({ data: emptyData(), problem: null })
  })

  it('saves and loads the same data', () => {
    const store = memory()
    expect(saveData(sample, store)).toBe(true)
    expect(JSON.parse(store['coffeen.v1']).version).toBe(1)
    expect(loadData(store)).toEqual({ data: sample, problem: null })
  })

  it('keeps unreadable data aside instead of overwriting it', () => {
    const store = memory({ 'coffeen.v1': '{broken' })
    const { data, problem } = loadData(store)
    expect(problem).toBe('unreadable')
    expect(data).toEqual(emptyData())
    const copies = unreadableCopies(store)
    expect(copies).toHaveLength(1)
    expect(copies[0].text).toBe('{broken')
    expect(store['coffeen.v1']).toBe('{broken') // untouched until the app saves
  })

  it('treats data from a newer app as unreadable, never guessing', () => {
    const store = memory({ 'coffeen.v1': JSON.stringify({ ...sample, version: 2 }) })
    expect(loadData(store).problem).toBe('unreadable')
  })

  it('says when the browser blocks storage, and keeps working', () => {
    const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
    expect(loadData(blocked).problem).toBe('unavailable')
    expect(saveData(sample, blocked)).toBe(false)
  })
})

describe('normalizeData', () => {
  it('drops entries that do not make sense and fills in what is missing', () => {
    const data = normalizeData({
      roasts: [{ id: 'r1', name: ' Guji ', color: 'nope', tagIds: ['t1', 'ghost'] }, { id: 'r2', name: '' }],
      tags: [{ id: 't1', name: 'blueberry' }],
      brews: [
        { id: 'ok', methodId: 'v60', roastId: 'r1', coffeeG: 15, waterG: 250, rating: 4, brewedAt: '2026-12-01T08:00:00Z' },
        { id: 'no-roast', methodId: 'v60', roastId: 'r2', coffeeG: 15, waterG: 250, rating: 4, brewedAt: '2026-12-01T08:00:00Z' },
        { id: 'bad-rating', methodId: 'v60', roastId: 'r1', coffeeG: 15, waterG: 250, rating: 9, brewedAt: '2026-12-01T08:00:00Z' },
        { id: 'bad-method', methodId: 'espresso', roastId: 'r1', coffeeG: 15, waterG: 250, rating: 4, brewedAt: '2026-12-01T08:00:00Z' },
      ],
    })
    expect(data.roasts).toHaveLength(1)
    expect(data.roasts[0]).toMatchObject({ name: 'Guji', color: 'orange', tagIds: ['t1'], roaster: '', archived: false })
    expect(data.brews.map((b) => b.id)).toEqual(['ok'])
    expect(data.brews[0].note).toBe('')
    expect(data.settings.ownedMethods).toEqual(['v60', 'french-press', 'moka-pot', 'aeropress'])
  })
  it('refuses what is not Coffeen data', () => {
    for (const raw of [null, [], 'text', {}, { roasts: [] }]) expect(normalizeData(raw)).toBe(null)
  })
})

describe('backup', () => {
  it('round-trips through the JSON file', () => {
    const text = exportBackup(sample, new Date('2026-12-03T12:00:00Z'))
    expect(JSON.parse(text)).toMatchObject({ app: 'coffeen', version: 1, exportedAt: '2026-12-03T12:00:00.000Z' })
    expect(parseBackup(text)).toEqual({ data: sample })
  })
  it('explains what is wrong with a file that is not a backup', () => {
    expect(parseBackup('hello').error).toMatch(/not JSON/)
    expect(parseBackup('{"roasts":[],"brews":[]}').error).toMatch(/not a Coffeen backup/)
    expect(parseBackup('{"app":"coffeen","version":9,"roasts":[],"brews":[]}').error).toMatch(/newer Coffeen/)
  })
})
