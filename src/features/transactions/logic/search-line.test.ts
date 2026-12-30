import { describe, expect, it } from 'vitest'
import type { FilterLists } from './filters'
import { readSearchLine, withoutText } from './search-line'

const lists: FilterLists = {
  category: [
    { id: 'taxi', name: 'Taxi', kind: 'expense', parentId: null },
    { id: 'transfer', name: 'Transfer', kind: null, parentId: null },
    { id: 'other-food', name: 'Other', kind: 'expense', parentId: null },
    { id: 'other-home', name: 'Other', kind: 'expense', parentId: null },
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

describe('dates, amounts and a period', () => {
  it.each([
    ['from:2026-10', [{ field: 'from', value: '2026-10' }]],
    ['from:2028-02-29', [{ field: 'from', value: '2028-02-29' }]],
    ['to:2026-10-15', [{ field: 'to', value: '2026-10-15' }]],
    ['>50', [{ field: 'min', value: '50' }]],
    ['<99.95', [{ field: 'max', value: '99.95' }]],
    ['>12,5', [{ field: 'min', value: '12,5' }]],
    [
      '50..100',
      [
        { field: 'min', value: '50' },
        { field: 'max', value: '100' },
      ],
    ],
    [
      '9.50..10',
      [
        { field: 'min', value: '9.50' },
        { field: 'max', value: '10' },
      ],
    ],
    ['period:2026-10', [{ field: 'period', value: '2026-10' }]],
    ['period:2026-06..2026-11', [{ field: 'period', value: '2026-06..2026-11' }]],
  ])('reads %s', (typed, filters) => {
    expect(read(typed)).toEqual({ filters, text: '', unreadable: [], left: '' })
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
    expect(read('half/price 50 12:30 wait..').text).toBe('half/price 50 12:30 wait..')
  })
})

describe('a word that cannot be read', () => {
  it.each([
    ['/taksi', 'No category “taksi”.'],
    ['@my_dog', 'No person “my dog”.'],
    ['shop:', 'Type a shop name after shop:.'],
    ['^', 'Type an event name after ^.'],
    ['itme:potato', '“itme:” is not a filter.'],
    ['from:', 'Type a real day or month, such as from:2026-10-15 or from:2026-10.'],
    ['from:2026-02-29', 'Type a real day or month, such as from:2026-10-15 or from:2026-10.'],
    ['to:2026-13', 'Type a real day or month, such as to:2026-10-15 or to:2026-10.'],
    ['to:yesterday', 'Type a real day or month, such as to:2026-10-15 or to:2026-10.'],
    ['>', 'Type an amount without a sign, such as >50.'],
    ['>=50', 'Type an amount without a sign, such as >50.'],
    ['<-50', 'Type an amount without a sign, such as <50.'],
    ['<1.234', 'at most 2 decimals'],
    ['50..', 'Type two amounts without a sign, such as 50..100.'],
    ['..100', 'Type two amounts without a sign, such as 50..100.'],
    ['50..1oo', 'Type two amounts without a sign, such as 50..100.'],
    ['50..1.234', 'at most 2 decimals'],
    ['100..50', 'Type the smaller amount first, such as 50..100.'],
    ['period:', 'not a month, such as 2026-10 or 2026-06..2026-11'],
    ['period:2026-13', 'not a month, such as 2026-10 or 2026-06..2026-11'],
    ['period:2026-11..2026-06', 'the first month goes first, such as 2026-06..2026-11'],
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

it('leaves the words that are no text yet, when a form takes the text over', () => {
  expect(withoutText('half /taxi price itme:', lists)).toBe('/taxi itme:')
  expect(withoutText('half price ', lists)).toBe('')
})

it('refuses the markers of the fields that a page leaves out, and reads the others', () => {
  const line = 'from:2026-10 to:2026-10-15 period:2026-06 >50'
  expect(readSearchLine(line, lists, true, ['from', 'to'])).toEqual({
    filters: [
      { field: 'period', value: '2026-06' },
      { field: 'min', value: '50' },
    ],
    text: '',
    unreadable: [
      { word: 'from:2026-10', reason: '“from:” is not a filter.' },
      { word: 'to:2026-10-15', reason: '“to:” is not a filter.' },
    ],
    left: 'from:2026-10 to:2026-10-15',
  })
})
