import { describe, expect, it } from 'vitest'
import {
  dayText,
  eventTimeline,
  mergeChoices,
  sortEntries,
  type Entry,
  whyNotDelete,
} from './entries'

const entry = (id: string, name: string): Entry => ({ id, name, uses: 0, inHeader: 0 })

describe('sorting entries', () => {
  it('sorts by name without regard to letter case and in the Turkmen alphabet', () => {
    const names = sortEntries([
      entry('1', 'zehra'),
      entry('2', 'Çaýy'),
      entry('3', 'Ahmet'),
      entry('4', 'çorba'),
      entry('5', 'Dilşat'),
    ]).map(({ name }) => name)
    expect(names).toEqual(['Ahmet', 'Çaýy', 'çorba', 'Dilşat', 'zehra'])
  })

  it('puts the measures before the counted units', () => {
    const units = [
      { ...entry('1', 'bottle'), builtIn: 0 },
      { ...entry('kg', 'kg'), builtIn: 1 },
      { ...entry('g', 'g'), builtIn: 1 },
    ]
    expect(sortEntries(units).map(({ name }) => name)).toEqual(['g', 'kg', 'bottle'])
  })

  it('does not change the list it is given', () => {
    const list = [entry('1', 'b'), entry('2', 'a')]
    sortEntries(list)
    expect(list.map(({ id }) => id)).toEqual(['1', '2'])
  })
})

describe('the entries to merge into', () => {
  it('are all the others, sorted', () => {
    const list = [entry('1', 'Mother'), entry('2', 'Mom'), entry('3', 'Aunt')]
    expect(mergeChoices(list, '2').map(({ id }) => id)).toEqual(['3', '1'])
  })

  it('are never a measure', () => {
    const list = [entry('1', 'pak'), entry('2', 'pack'), { ...entry('kg', 'kg'), builtIn: 1 }]
    expect(mergeChoices(list, '1').map(({ id }) => id)).toEqual(['2'])
  })
})

const why = (uses: number, productUses?: number) =>
  whyNotDelete({ id: 'pack', name: 'pack', uses, productUses })

describe('why an entry cannot be deleted', () => {
  it('names the transactions first, and a product when only that uses the unit', () => {
    expect(why(2)).toBe('Cannot be deleted while it has transactions.')
    expect(why(2, 1)).toBe('Cannot be deleted while it has transactions.')
    expect(why(1, 1)).toBe('Cannot be deleted while a product uses it.')
    expect(why(0, 0)).toBeUndefined()
  })
})

describe('writing a day', () => {
  it('names the month and keeps the day whatever the time zone', () => {
    expect(dayText('2026-12-05')).toBe('5 Dec 2026')
    expect(dayText('2026-01-31')).toBe('31 Jan 2026')
  })
})

describe('the timeline of an event', () => {
  const today = '2026-07-02'

  it('says there are no dates when it has none', () => {
    expect(eventTimeline({ startDate: null, endDate: null }, today)).toBeUndefined()
  })

  it('draws the range of a start and an end as a share of the year, with today marked', () => {
    // 2026 has 365 days, so day 0 is 1 Jan and day 365 is 1 Jan 2027.
    const timeline = eventTimeline({ startDate: '2026-01-01', endDate: '2026-07-02' }, today)
    expect(timeline).toEqual({
      text: '1 Jan 2026 → 2 Jul 2026',
      from: 0,
      to: (182 / 365) * 100,
      today: (182 / 365) * 100,
    })
  })

  it('runs a start with no end on to today and says it goes on', () => {
    const timeline = eventTimeline({ startDate: '2026-04-11', endDate: null }, today)
    expect(timeline).toMatchObject({
      text: '11 Apr 2026 → goes on',
      from: (100 / 365) * 100,
      to: (182 / 365) * 100,
    })
  })

  it('draws a start after today with no end as a mark, not a bar of negative width', () => {
    const timeline = eventTimeline({ startDate: '2026-10-01', endDate: null }, today)
    expect(timeline).toMatchObject({
      text: '1 Oct 2026 → goes on',
      from: (273 / 365) * 100,
      to: (273 / 365) * 100,
    })
  })

  it('starts an end with no start at the first day of the year', () => {
    const timeline = eventTimeline({ startDate: null, endDate: '2026-04-11' }, today)
    expect(timeline).toMatchObject({
      text: 'no start → 11 Apr 2026',
      from: 0,
      to: (100 / 365) * 100,
    })
  })

  it('keeps the bar inside the year when the event is in another year', () => {
    const timeline = eventTimeline({ startDate: '2025-11-02', endDate: '2027-02-01' }, today)
    expect(timeline).toMatchObject({ text: '2 Nov 2025 → 1 Feb 2027', from: 0, to: 100 })
  })
})
