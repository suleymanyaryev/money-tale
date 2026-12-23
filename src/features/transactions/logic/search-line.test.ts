import { describe, expect, it } from 'vitest'
import type { FilterLists } from './filters'
import { readSearchLine } from './search-line'

const lists: FilterLists = {
  category: [
    { id: 'taxi', name: 'Taxi' },
    { id: 'transfer', name: 'Transfer' },
    { id: 'other-food', name: 'Other' },
    { id: 'other-home', name: 'Other' },
  ],
  person: [{ id: 'son', name: 'My son' }],
  tag: [{ id: 'home-ag', name: 'home-ag' }],
  event: [{ id: 'new-year', name: 'Täze ýyl' }],
  wallet: [{ id: 'cash', name: 'Cash TMT' }],
  item: [{ id: 'potato', name: 'Potato' }],
  shop: [{ id: 'ak-gaya', name: 'Ak gaya' }],
}
const read = (text: string, isDone = true) => readSearchLine(text, lists, isDone)

describe('names', () => {
  it.each([
    ['/taxi', 'category', 'taxi'],
    ['/transfer', 'category', 'transfer'],
    ['@my_son', 'person', 'son'],
    ['#HOME-AG', 'tag', 'home-ag'],
    ['^TÄZE_ÝYL', 'event', 'new-year'],
    ['$cash_tmt', 'wallet', 'cash'],
    ['item:potato', 'item', 'potato'],
    ['shop:ak_gaya', 'shop', 'ak-gaya'],
  ])('reads %s', (typed, field, value) => {
    expect(read(typed)).toEqual({ filters: [{ field, value }], text: '', unreadable: [], left: '' })
  })

  it('takes every category of a name that several have', () => {
    expect(read('/other').filters).toEqual([
      { field: 'category', value: 'other-food' },
      { field: 'category', value: 'other-home' },
    ])
  })
})

describe('a lone ?', () => {
  const toFinish = { field: 'finish', value: 'yes' }

  it('is the filter "to finish", among other words', () => {
    expect(read('door ? /taxi')).toEqual({
      filters: [toFinish, { field: 'category', value: 'taxi' }],
      text: 'door',
      unreadable: [],
      left: 'door',
    })
  })

  it('is read at the space after it, and is no text before that', () => {
    expect(read('?', false)).toEqual({ filters: [], text: '', unreadable: [], left: '?' })
    expect(read('? ', false)).toMatchObject({ filters: [toFinish], left: '' })
  })

  it('is text inside a word', () => {
    expect(read('why? ??')).toMatchObject({ filters: [], text: 'why? ??' })
  })
})

describe('text', () => {
  it('is every bare word, around the filters', () => {
    expect(read('washing /taxi powder #home-ag')).toEqual({
      filters: [
        { field: 'category', value: 'taxi' },
        { field: 'tag', value: 'home-ag' },
      ],
      text: 'washing powder',
      unreadable: [],
      left: 'washing powder',
    })
  })

  it('may hold a marker inside a word, a number and a time', () => {
    expect(read('half/price 50 12:30').text).toBe('half/price 50 12:30')
  })
})

describe('a word that cannot be read', () => {
  it.each([
    ['/taksi', 'No category “taksi”.'],
    ['@my_dog', 'No person “my dog”.'],
    ['shop:', 'Type a shop name after shop:.'],
    ['^', 'Type an event name after ^.'],
    ['itme:potato', '“itme:” is not a filter.'],
  ])('keeps %s with its reason', (word, reason) => {
    expect(read(`half ${word} /taxi`)).toEqual({
      filters: [{ field: 'category', value: 'taxi' }],
      text: 'half',
      unreadable: [{ word, reason }],
      left: `half ${word}`,
    })
  })
})

describe('while typing', () => {
  it('leaves the last word, which has no space after it yet', () => {
    expect(read('door /taxi', false)).toEqual({
      filters: [],
      text: 'door',
      unreadable: [],
      left: 'door /taxi',
      typing: { field: 'category', name: 'taxi' },
    })
  })

  it('reads a filter at the space after it, and keeps the place for the next word', () => {
    expect(read('door /taxi ', false)).toEqual({
      filters: [{ field: 'category', value: 'taxi' }],
      text: 'door',
      unreadable: [],
      left: 'door ',
    })
  })

  it('counts the last bare word as text', () => {
    expect(read('half pri', false)).toEqual({
      filters: [],
      text: 'half pri',
      unreadable: [],
      left: 'half pri',
    })
  })

  it('reads a name being typed with its spaces', () => {
    expect(read('@my_s', false).typing).toEqual({ field: 'person', name: 'my s' })
  })

  it('gives no reason for a word that is still being typed', () => {
    expect(read('itme:', false)).toEqual({ filters: [], text: '', unreadable: [], left: 'itme:' })
  })

  it('leaves nothing of a line that was one filter', () => {
    expect(read('/taxi ', false).left).toBe('')
  })
})
