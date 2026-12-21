import { describe, expect, it } from 'vitest'
import { dayText, mergeChoices, sortEntries, typedName, type Entry } from './entries'

const entry = (id: string, name: string): Entry => ({ id, name, uses: 0 })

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
})

describe('writing a name as in the quick line', () => {
  it('puts the marker before it and _ for each space', () => {
    expect(typedName('@', 'My son')).toBe('@My_son')
    expect(typedName('@', 'Wife')).toBe('@Wife')
  })
})

describe('writing a day', () => {
  it('names the month and keeps the day whatever the time zone', () => {
    expect(dayText('2026-12-05')).toBe('5 Dec 2026')
    expect(dayText('2026-01-31')).toBe('31 Jan 2026')
  })
})
