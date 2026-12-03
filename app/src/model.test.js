import { describe, expect, it } from 'vitest'
import {
  addBrew, addRoast, addTag, brewProblems, brewsThisWeek, emptyData, formatRatio, groupByDay,
  lastMethod, parseGrams, prefill, ratio, removeRoast, roastProblems, roastsByRecent,
} from './model.js'

// Local times, so the tests pass in any time zone.
const at = (y, m, d, h = 8, min = 0) => new Date(y, m - 1, d, h, min).toISOString()
const brew = (id, methodId, roastId, brewedAt, coffeeG = 15, waterG = 250) =>
  ({ id, methodId, roastId, coffeeG, waterG, rating: 4, note: '', brewedAt })
const roast = (id, createdAt = at(2026, 11, 1), archived = false) =>
  ({ id, name: id, roaster: '', tagIds: [], color: 'orange', archived, createdAt })

describe('ratio', () => {
  it('is the water per gram of coffee, to one decimal', () => {
    expect(ratio(15, 250)).toBe(16.7)
    expect(ratio(30, 500)).toBe(16.7)
    expect(ratio(18, 120)).toBe(6.7)
    expect(ratio(20, 300)).toBe(15)
  })
  it('has no value without both amounts', () => {
    expect(ratio(0, 250)).toBe(null)
    expect(ratio(15, null)).toBe(null)
    expect(formatRatio(0, 250)).toBe('1:–')
    expect(formatRatio(15, 250)).toBe('1:16.7')
  })
})

describe('parseGrams', () => {
  it('reads typed grams, with a dot or a comma', () => {
    expect(parseGrams('15')).toBe(15)
    expect(parseGrams(' 15,5 ')).toBe(15.5)
    expect(parseGrams('15.55')).toBe(15.6)
  })
  it('refuses what is not an amount', () => {
    for (const t of ['', 'abc', '0', '-3', '99999']) expect(parseGrams(t)).toBe(null)
  })
})

describe('prefill', () => {
  const roasts = [roast('a'), roast('b'), roast('old', undefined, true)]
  const brews = [
    brew('1', 'v60', 'a', at(2026, 12, 1), 15, 250),
    brew('2', 'v60', 'b', at(2026, 12, 2), 16, 260),
    brew('3', 'french-press', 'old', at(2026, 12, 3), 30, 500),
  ]
  it('copies the last brew with the same method', () => {
    expect(prefill('v60', brews, roasts)).toEqual({ coffeeG: 16, waterG: 260, roastId: 'b' })
  })
  it('does not pick an archived roast', () => {
    expect(prefill('french-press', brews, roasts)).toEqual({ coffeeG: 30, waterG: 500, roastId: null })
  })
  it("uses the method's starting grams the first time", () => {
    expect(prefill('moka-pot', brews, roasts)).toEqual({ coffeeG: 18, waterG: 120, roastId: null })
    expect(prefill('aeropress', [], roasts)).toEqual({ coffeeG: 15, waterG: 220, roastId: null })
  })
})

describe('roastsByRecent', () => {
  it('puts the most recently brewed first, then the newest, and hides archived ones', () => {
    const roasts = [roast('never', at(2026, 11, 20)), roast('used', at(2026, 11, 1)), roast('older', at(2026, 10, 1)), roast('gone', at(2026, 12, 1), true)]
    const brews = [brew('1', 'v60', 'used', at(2026, 12, 2)), brew('2', 'v60', 'older', at(2026, 11, 25))]
    expect(roastsByRecent(roasts, brews).map((r) => r.id)).toEqual(['used', 'older', 'never'])
  })
})

describe('lastMethod', () => {
  it('is the method of the newest brew among the owned ones', () => {
    const brews = [brew('1', 'moka-pot', 'a', at(2026, 12, 3)), brew('2', 'v60', 'a', at(2026, 12, 2))]
    expect(lastMethod(brews)).toBe('moka-pot')
    expect(lastMethod(brews, ['v60'])).toBe('v60')
    expect(lastMethod([])).toBe(null)
  })
})

describe('groupByDay', () => {
  const now = new Date(2026, 11, 3, 9, 0)
  it('groups newest first, with Today, Yesterday and dates', () => {
    const brews = [
      brew('a', 'v60', 'r', at(2026, 12, 1, 8, 30)),
      brew('b', 'v60', 'r', at(2026, 12, 3, 8, 12)),
      brew('c', 'v60', 'r', at(2026, 12, 2, 7, 55)),
      brew('d', 'v60', 'r', at(2026, 12, 2, 15, 40)),
    ]
    const groups = groupByDay(brews, now)
    expect(groups.map((g) => g.label)).toEqual(['Today', 'Yesterday', 'Tuesday 1 December'])
    expect(groups[1].brews.map((b) => b.id)).toEqual(['d', 'c'])
  })
  it('adds the year for another year', () => {
    expect(groupByDay([brew('a', 'v60', 'r', at(2025, 12, 31))], now)[0].label).toBe('Wednesday 31 December 2025')
  })
  it('counts the last seven days', () => {
    const brews = [brew('a', 'v60', 'r', at(2026, 12, 3)), brew('b', 'v60', 'r', at(2026, 11, 27)), brew('c', 'v60', 'r', at(2026, 11, 26, 23))]
    expect(brewsThisWeek(brews, now)).toBe(2)
  })
})

describe('adding and removing', () => {
  it('adds a brew with a trimmed note and the given time', () => {
    const { data, brew: b } = addBrew(emptyData(), { methodId: 'v60', roastId: 'r', coffeeG: 15, waterG: 250, rating: 4, note: '  sweet ', brewedAt: at(2026, 12, 3) }, new Date(2026, 11, 3, 9))
    expect(data.brews).toHaveLength(1)
    expect(b.note).toBe('sweet')
    expect(b.brewedAt).toBe(at(2026, 12, 3))
    expect(b.createdAt).toBe(new Date(2026, 11, 3, 9).toISOString())
  })
  it('says what is missing before saving a brew', () => {
    const roasts = [roast('r')]
    expect(brewProblems({ methodId: 'v60', roastId: 'r', coffeeG: 15, waterG: 250, rating: 3 }, roasts)).toEqual([])
    expect(brewProblems({ methodId: 'v60', roastId: null, coffeeG: 15, waterG: 250, rating: 0 }, roasts)).toEqual(['Pick a roast.', 'Give it a verdict.'])
  })
  it('adds a roast, and needs a name', () => {
    const { data, roast: r } = addRoast(emptyData(), { name: ' Guji ', roaster: 'Little Kiln', tagIds: ['t', 't'], color: 'violet' })
    expect(data.roasts).toEqual([r])
    expect(r).toMatchObject({ name: 'Guji', tagIds: ['t'], archived: false })
    expect(roastProblems({ name: '  ' })).toEqual(['Give the roast a name.'])
  })
  it('finds an existing tasting note instead of repeating it', () => {
    let { data, tag } = addTag(emptyData(), '  Red   fruit ')
    expect(tag.name).toBe('red fruit')
    const again = addTag(data, 'RED FRUIT')
    expect(again.tag.id).toBe(tag.id)
    expect(again.data.tags).toHaveLength(1)
    expect(addTag(data, '   ').tag).toBe(null)
  })
  it('archives a roast that has brews, and deletes one that has none', () => {
    const data = { ...emptyData(), roasts: [roast('used'), roast('unused')], brews: [brew('1', 'v60', 'used', at(2026, 12, 1))] }
    const after = removeRoast(removeRoast(data, 'used'), 'unused')
    expect(after.roasts).toEqual([{ ...roast('used'), archived: true }])
    expect(after.brews).toHaveLength(1)
  })
})
