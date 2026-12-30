import { describe, expect, it } from 'vitest'
import type { Chosen } from './chosen'
import { chosenLook } from './chosen-look'
import { reportOf, type ReportRow } from './report'
import { bareRow } from './row-fixture'

const of = (categoryId: string, amount: number, extra: Partial<ReportRow> = {}): ReportRow => ({
  ...bareRow,
  id: `${categoryId} ${amount}`,
  amount,
  categoryId,
  kind: 'expense',
  name: categoryId,
  ...extra,
})
const underFood = (categoryId: string, amount: number, extra?: Partial<ReportRow>) =>
  of(categoryId, amount, { parentId: 'food', parentName: 'Food', ...extra })
const on = (date: string, amount: number) => of('food', -amount, { date })
const potato = {
  itemId: 'potato',
  itemName: 'Potato',
  parentItemId: 'vegetables',
  parentItemName: 'Vegetables',
}
const vegetables = { itemId: 'vegetables', itemName: 'Vegetables' }
const meat = { itemId: 'meat', itemName: 'Meat' }
const bazaar = { shopId: 'bazaar', shopName: 'Bazaar' }

/** December 2026, with a usual that is November alone. */
const dates = {
  span: 'month',
  month: '2026-12',
  today: '2027-01-09',
  firstDate: '2026-11-01',
} as const
const chosenIn = (
  rows: ReportRow[],
  {
    key = 'food',
    side = 'expense',
    areBarsRead = true,
    ...when
  }: Partial<Chosen & Record<'today' | 'firstDate', string>> = {},
) => reportOf(rows, { ...dates, ...when }, { key, side, areBarsRead }).chosen!

describe('the transactions of a chosen category', () => {
  const rows = [
    underFood('market', -51_000),
    underFood('cafe', -82_000),
    of('food', -9000),
    // A refund.
    underFood('market', 1500),
    // Dollars, whose rounding is its own.
    underFood('market', -3, { currency: 'USD', rate: 19.5 }),
    of('home', -70_000),
    of('salary', 90_000, { kind: 'income' }),
    { ...bareRow, id: 'none out', amount: -400 },
    { ...bareRow, id: 'none in', amount: 700 },
    of('correction', -30, { kind: null }),
    underFood('market', -68_000, { date: '2026-11-10' }),
  ]
  const ids = (key: string, side: Chosen['side'] = 'expense') =>
    chosenIn(rows, { key, side }).transactions.map(({ id }) => id)

  it('are those of all its children and its own', () => {
    expect(ids('food')).toEqual([
      'market -51000',
      'cafe -82000',
      'food -9000',
      'market 1500',
      'market -3',
    ])
  })

  it('are only its own for a child, and for what sits on the parent itself', () => {
    expect(ids('market')).toEqual(['market -51000', 'market 1500', 'market -3'])
    expect(ids('food-itself')).toEqual(['food -9000'])
  })

  it('are the lines with no category of its side', () => {
    expect(ids('none-expense')).toEqual(['none out'])
    expect(ids('none-income', 'income')).toEqual(['none in'])
  })

  it('make up its amount to the minor unit, as its row in the list has it', () => {
    // 51,000 + 82,000 + 9,000 - 1,500 + 59 (58.5 rounds up).
    expect(chosenIn(rows)).toMatchObject({ amount: 140_559, before: 68_000 })
    expect(chosenIn(rows, { key: 'market' })).toMatchObject({ amount: 49_559, before: 68_000 })
    const { lines } = reportOf(rows, dates)
    for (const line of [...lines.expense, ...lines.expense.flatMap(({ children }) => children)]) {
      expect(chosenIn(rows, { key: line.key })).toMatchObject({
        amount: line.amount,
        before: line.before,
      })
    }
  })

  it('are none in a month without it, where it has a usual or nothing to compare with', () => {
    const november = [on('2026-11-10', 500)]
    expect(chosenIn(november)).toMatchObject({ amount: 0, before: 500, transactions: [] })
    expect(chosenIn(november, { firstDate: '2026-12-01' }).before).toBeUndefined()
  })
})

describe('the items and the shops of a chosen category', () => {
  it('are grouped by the parent item, the largest first and the lines without one last', () => {
    const { items } = chosenIn([
      of('food', -500, vegetables),
      of('food', -1000, potato),
      of('food', -9000),
      of('food', -2000, meat),
      of('home', -7000, meat),
      of('food', -300, { ...meat, date: '2026-11-10' }),
    ])
    expect(items).toEqual([
      { id: 'meat', name: 'Meat', amount: 2000 },
      { id: 'vegetables', name: 'Vegetables', amount: 1500 },
      { id: null, name: 'None', amount: 9000 },
    ])
  })

  it('count a refund as less, and an income above zero', () => {
    expect(chosenIn([of('food', -500, bazaar), of('food', 200, bazaar)]).shops).toEqual([
      { id: 'bazaar', name: 'Bazaar', amount: 300 },
    ])
    const sold = of('sales', 800, { kind: 'income', ...bazaar })
    expect(chosenIn([sold], { key: 'sales', side: 'income' }).shops).toEqual([
      { id: 'bazaar', name: 'Bazaar', amount: 800 },
    ])
  })

  it('are left out where no line has one', () => {
    expect(chosenIn([of('food', -500, bazaar)])).toMatchObject({
      items: [],
      shops: [{ name: 'Bazaar' }],
    })
    expect(chosenIn([])).toMatchObject({ items: [], shops: [] })
  })
})

describe('the bars of a chosen category', () => {
  it('are the twelve months that end with the shown one, a month without it at zero', () => {
    const { bars } = chosenIn([
      on('2026-12-31', 400),
      on('2026-12-01', 30),
      on('2026-11-10', 500),
      on('2026-01-01', 70),
      on('2025-12-31', 999),
      of('home', -888, { date: '2026-05-05' }),
    ])
    expect(bars?.months).toHaveLength(12)
    expect(bars?.months[0]).toEqual({ month: '2026-01', amount: 70 })
    expect(bars?.months.slice(-3)).toEqual([
      { month: '2026-10', amount: 0 },
      { month: '2026-11', amount: 500 },
      { month: '2026-12', amount: 430 },
    ])
  })

  it('have the usual of whole months across them, also on the current month', () => {
    const rows = [on('2026-11-10', 500), on('2026-11-25', 300), on('2026-10-01', 200)]
    const when = { today: '2026-12-18', firstDate: '2026-10-01' }
    const chosen = chosenIn(rows, when)
    expect(chosen.before).toBe(350)
    expect(chosen.bars?.usual).toBe(500)
    expect(chosenIn(rows, { firstDate: '2026-12-01' }).bars?.usual).toBeUndefined()
  })

  it('of a year are its twelve months, with no usual across them and none marked', () => {
    const rows = [on('2025-12-31', 999), on('2026-01-01', 70), on('2026-12-31', 400)]
    const { chosen } = reportOf(
      rows,
      { span: 'year', year: 2026, today: '2027-01-09', firstDate: '2025-01-01' },
      { key: 'food', side: 'expense', areBarsRead: true },
    )
    expect(chosen).toMatchObject({ amount: 470, before: 999 })
    expect(chosen?.bars).toMatchObject({ usual: undefined, shown: undefined })
    expect(chosen?.bars?.months).toHaveLength(12)
    expect(chosen?.bars?.months[0]).toEqual({ month: '2026-01', amount: 70 })
    expect(chosen?.bars?.months[11]).toEqual({ month: '2026-12', amount: 400 })
  })

  it('are none in all time, which has all the transactions', () => {
    const { chosen } = reportOf(
      [on('2020-05-05', 5), on('2026-12-31', 400)],
      { span: 'all', today: '2027-01-09', firstDate: '2020-05-05' },
      { key: 'food', side: 'expense', areBarsRead: true },
    )
    expect(chosen).toMatchObject({ amount: 405, before: undefined, bars: undefined })
    expect(chosen?.transactions).toHaveLength(2)
  })

  it('are unknown until the months before the report are read', () => {
    const rows = [on('2026-12-01', 30)]
    expect(chosenIn(rows, { areBarsRead: false })).toMatchObject({
      amount: 30,
      bars: undefined,
    })
  })
})

it('leaves out of a chosen category what is dated after today', () => {
  const rows = [on('2026-12-18', 30), on('2026-12-19', 500)]
  const chosen = chosenIn(rows, { today: '2026-12-18' })
  expect(chosen).toMatchObject({ amount: 30, transactions: [{ date: '2026-12-18' }] })
  expect(chosen.bars?.months.at(-1)).toEqual({ month: '2026-12', amount: 30 })
})

describe('the category that an address chooses', () => {
  const food = {
    id: 'food',
    name: 'Food',
    kind: 'expense',
    parentId: null,
    icon: 'utensils',
    color: 'green',
  } as const
  const cafe = {
    ...food,
    id: 'cafe',
    name: 'Cafe',
    parentId: 'food',
    icon: 'coffee',
    color: null,
  } as const
  const debt = { ...food, id: 'debt', name: 'Debt', kind: null } as const
  const look = (key: string) => chosenLook(key, [food, cafe, debt])

  it('is one of the list, a child in the colour of its parent', () => {
    expect(look('food')).toEqual({
      name: 'Food',
      icon: 'utensils',
      color: 'green',
      side: 'expense',
    })
    expect(look('cafe')).toEqual({ name: 'Cafe', icon: 'coffee', color: 'green', side: 'expense' })
  })

  it('may be what sits on a parent itself, or the lines with no category', () => {
    expect(look('food-itself')).toMatchObject({ name: 'Food itself', side: 'expense' })
    expect(look('none-income')).toEqual({
      name: 'No category',
      icon: null,
      color: null,
      side: 'income',
    })
    expect(look('none-expense')).toMatchObject({ side: 'expense' })
  })

  it.each(['gone', 'cafe-itself', 'gone-itself', 'debt', ''])('is none for %j', (key) => {
    expect(look(key)).toBeUndefined()
  })
})
