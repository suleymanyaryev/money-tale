import { describe, expect, it } from 'vitest'
import { filterParams, readFilters } from './filter-params'
import {
  addFilters,
  filterText,
  knownFilters,
  removeFilter,
  startingFilters,
  type Filter,
  type FilterLists,
} from './filters'

const lists: FilterLists = {
  category: [{ id: 'c1', name: 'Taxi', kind: 'expense', parentId: null }],
  person: [{ id: 'p1', name: 'My son' }],
  tag: [{ id: 't1', name: 'home-ag' }],
  event: [{ id: 'e1', name: 'Ramadan 2026' }],
  wallet: [{ id: 'w1', name: 'Cash' }],
  item: [{ id: 'i1', name: 'Potato' }],
  shop: [{ id: 's1', name: 'Ak gaya' }],
}
const text = (value: string): Filter => ({ field: 'text', value })
const taxi: Filter = { field: 'category', value: 'c1' }
const toFinish: Filter = { field: 'finish', value: 'yes' }

describe('editing filters', () => {
  it('adds to them, and holds the same value once', () => {
    expect(addFilters([text('door')], [taxi, text('door'), text('half')])).toEqual([
      text('door'),
      taxi,
      text('half'),
    ])
  })

  it('puts a new date limit, amount limit or period in the place of the old one', () => {
    const old: Filter[] = [
      { field: 'from', value: '2026-01' },
      { field: 'to', value: '2026-02' },
      { field: 'min', value: '50' },
      { field: 'max', value: '100' },
      { field: 'period', value: '2026-10' },
      taxi,
    ]
    const added: Filter[] = [
      { field: 'period', value: '2026-11' },
      { field: 'max', value: '90' },
      { field: 'min', value: '60' },
      { field: 'to', value: '2026-04' },
      { field: 'from', value: '2026-03' },
    ]
    expect(addFilters(old, added)).toEqual([...added.toReversed(), taxi])
  })

  it('starts a search in the wallet shown', () => {
    expect(startingFilters('w1')).toEqual([{ field: 'wallet', value: 'w1' }])
  })

  it('starts a search from nothing with all wallets shown', () => {
    expect(startingFilters(undefined)).toEqual([])
  })

  it('removes one value of a field', () => {
    expect(removeFilter([text('door'), text('half'), taxi], text('half'))).toEqual([
      text('door'),
      taxi,
    ])
  })

  it('drops a filter whose id no longer exists', () => {
    const gone: Filter = { field: 'category', value: 'gone' }
    expect(knownFilters([taxi, gone, text('gone'), toFinish], lists)).toEqual([
      taxi,
      text('gone'),
      toFinish,
    ])
  })
})

it.each<[Filter, string]>([
  [text('at the door'), '“at the door”'],
  [taxi, '/Taxi'],
  [{ field: 'person', value: 'p1' }, '@My son'],
  [{ field: 'tag', value: 't1' }, '#home-ag'],
  [{ field: 'event', value: 'e1' }, '^Ramadan 2026'],
  [{ field: 'wallet', value: 'w1' }, '$Cash'],
  [{ field: 'item', value: 'i1' }, 'item:Potato'],
  [{ field: 'shop', value: 's1' }, 'shop:Ak gaya'],
  [toFinish, 'to finish'],
  [{ field: 'from', value: '2026-10' }, 'from:2026-10'],
  [{ field: 'to', value: '2026-10-15' }, 'to:2026-10-15'],
  [{ field: 'min', value: '50' }, '>50'],
  [{ field: 'max', value: '99.95' }, '<99.95'],
  [{ field: 'period', value: '2026-06..2026-11' }, 'period:2026-06..2026-11'],
])('writes %j as %s', (filter, written) => {
  expect(filterText(filter, lists)).toBe(written)
})

const category = (id: string, name: string, extra: object = {}) => ({
  id,
  name,
  kind: 'expense' as const,
  parentId: null,
  ...extra,
})

it('tells categories that share a name apart, an archived one too', () => {
  const shared: FilterLists = {
    ...lists,
    category: [
      category('food', 'Food'),
      category('other', 'Other'),
      category('other-food', 'Other', { parentId: 'food', archived: 1 }),
      category('other-in', 'other', { kind: 'income' }),
      category('debt', 'Debt', { kind: null }),
      category('own-debt', 'Debt'),
    ],
  }
  const texts = shared.category.map(({ id }) =>
    filterText({ field: 'category', value: id }, shared),
  )
  expect(texts).toEqual([
    '/Food',
    '/Other (expense)',
    '/Other (Food, expense)',
    '/other (income)',
    '/Debt (built in)',
    '/Debt (expense)',
  ])
})

describe('filters in the URL', () => {
  it('come back as they were', () => {
    const filters = [text('door'), taxi, { field: 'category', value: 'c2' } as const, text('50')]
    const params = filterParams(filters)
    expect(params).toEqual({ text: ['door', '50'], category: ['c1', 'c2'] })
    expect(readFilters(params)).toEqual([
      text('door'),
      text('50'),
      taxi,
      { field: 'category', value: 'c2' },
    ])
  })

  it('may be written by hand with one value', () => {
    expect(readFilters({ category: 'c1', text: 50 })).toEqual([taxi, text('50')])
  })

  it('have "to finish" as yes, and nothing else', () => {
    expect(filterParams([toFinish])).toEqual({ finish: ['yes'] })
    expect(readFilters({ finish: ['no', 'yes', 1] })).toEqual([toFinish])
  })

  it('hold dates, amounts and a period', () => {
    const filters: Filter[] = [
      { field: 'from', value: '2026-10' },
      { field: 'to', value: '2026-10-15' },
      { field: 'min', value: '50' },
      { field: 'max', value: '99.95' },
      { field: 'period', value: '2026-06..2026-11' },
    ]
    expect(readFilters(filterParams(filters))).toEqual(filters)
    expect(knownFilters(filters, lists)).toEqual(filters)
  })

  it('hold one limit of a kind, the last one', () => {
    expect(readFilters({ min: [50, 60] })).toEqual([{ field: 'min', value: '60' }])
  })

  it('leave out an impossible date, amount and period', () => {
    expect(
      readFilters({
        from: '2026-02-30',
        to: 2026,
        min: -5,
        max: 'many',
        period: '2026-11..2026-06',
      }),
    ).toEqual([])
  })

  it('leave out the fields that the page does not take', () => {
    const params = { from: ['2026-10'], to: ['2026-10-15'], min: ['50'], category: ['c1'] }
    expect(readFilters(params, ['from', 'to'])).toEqual([{ field: 'min', value: '50' }, taxi])
  })

  it('leaves out what cannot be read', () => {
    expect(
      readFilters({ person: { id: 'p1' }, tag: [null, '', 't1'], text: '  ', toString: 'x' }),
    ).toEqual([{ field: 'tag', value: 't1' }])
  })
})
