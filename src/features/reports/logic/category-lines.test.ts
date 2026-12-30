import { describe, expect, it } from 'vitest'
import type { CategoryLine } from './category-lines'
import { reportOf, type ReportDates, type ReportRow } from './report'
import { bareRow } from './row-fixture'

/** A row of a category named as its id. */
const of = (categoryId: string, amount: number, extra: Partial<ReportRow> = {}): ReportRow => ({
  ...bareRow,
  amount,
  categoryId,
  kind: 'expense',
  name: categoryId,
  icon: 'car',
  color: 'red',
  ...extra,
})
const underFood = (categoryId: string, amount: number, extra?: Partial<ReportRow>) =>
  of(categoryId, amount, {
    parentId: 'Food',
    parentName: 'Food',
    parentIcon: 'utensils',
    color: 'green',
    ...extra,
  })
const on = (date: string, categoryId: string, amount: number) => of(categoryId, amount, { date })
const noCategory = (amount: number): ReportRow => ({ ...bareRow, amount })
const november = { date: '2026-11-10' }
const income = { kind: 'income' } as const

/** December 2026 with a usual that is November alone. */
const compared = {
  span: 'month',
  month: '2026-12',
  today: '2027-01-09',
  firstDate: '2026-11-01',
} as const
const alone = { ...compared, firstDate: '2026-12-01' }

const brief = (lines: CategoryLine[]) =>
  lines.map(({ name, amount, before }) => [name, amount, before])

describe('the lines of the categories', () => {
  it('are ordered by the size of the change, either way, with the income apart', () => {
    const { lines } = reportOf(
      [
        of('Food', -9000),
        of('Food', -4000, november),
        of('Rent', -50_000),
        of('Rent', -50_000, november),
        of('Clothes', -1000),
        of('Clothes', -9000, november),
        of('Gifts', 500, income),
        of('Gifts', 700, { ...november, ...income }),
        of('Salary', 90_000, income),
        of('Salary', 80_000, { ...november, ...income }),
      ],
      compared,
    )
    expect(brief(lines.expense)).toEqual([
      ['Clothes', 1000, 9000],
      ['Food', 9000, 4000],
      ['Rent', 50_000, 50_000],
    ])
    expect(brief(lines.income)).toEqual([
      ['Salary', 90_000, 80_000],
      ['Gifts', 500, 700],
    ])
  })

  it('are ordered by amount with nothing to compare with', () => {
    const { lines } = reportOf(
      [of('Food', -4000), of('Shoes', 700), of('Rent', -50_000), of('Taxi', -300)],
      alone,
    )
    expect(brief(lines.expense)).toEqual([
      ['Rent', 50_000, undefined],
      ['Food', 4000, undefined],
      ['Taxi', 300, undefined],
      ['Shoes', -700, undefined],
    ])
  })

  it('have a category that is empty now, and none that was empty all along', () => {
    const { lines } = reportOf(
      [
        of('Gifts', -300, november),
        // Before the months that the usual is made of.
        of('Travel', -800, { date: '2026-05-10' }),
      ],
      compared,
    )
    expect(brief(lines.expense)).toEqual([['Gifts', 0, 300]])
  })

  it('count the usual of the current month up to the same day', () => {
    const { lines } = reportOf(
      [
        of('Food', -900),
        of('Food', -400, { date: '2026-11-18' }),
        of('Food', -70_000, { date: '2026-11-19' }),
      ],
      { ...compared, today: '2026-12-18' },
    )
    expect(brief(lines.expense)).toEqual([['Food', 900, 400]])
  })

  it('have the lines with no category on the side of their sign, and a refund in its category', () => {
    const { lines } = reportOf(
      [noCategory(-250), noCategory(90), of('Food', -900), of('Food', 200)],
      alone,
    )
    expect(brief(lines.expense)).toEqual([
      ['Food', 700, undefined],
      ['No category', 250, undefined],
    ])
    expect(brief(lines.income)).toEqual([['No category', 90, undefined]])
    expect(lines.income[0]).toMatchObject({ categoryId: null, icon: null, color: null })
  })

  it('have the fees in Commission, and no correction', () => {
    const { lines } = reportOf(
      [
        of('commission', -25, { name: 'Commission' }),
        of('commission', -30, { name: 'Commission' }),
        of('correction', -700, { kind: null }),
      ],
      alone,
    )
    expect(brief(lines.expense)).toEqual([['Commission', 55, undefined]])
    expect(lines.income).toEqual([])
  })

  it('convert each transaction with its own rate and round each, as the card does', () => {
    const rows = [of('Food', -1, { rate: 1.5 }), of('Food', -1, { rate: 1.5 })]
    const { lines, expense } = reportOf(rows, alone)
    expect(brief(lines.expense)).toEqual([['Food', 4, undefined]])
    expect(expense.amount).toBe(4)
  })
})

describe('a parent', () => {
  it('counts its children and what sits on it, and holds a line of each', () => {
    const { lines } = reportOf(
      [
        underFood('Cafe', -3000),
        underFood('Cafe', -1000, november),
        underFood('Market', -500),
        underFood('Market', -5500, november),
        of('Food', -40, { icon: 'utensils', color: 'green' }),
      ],
      compared,
    )
    expect(brief(lines.expense)).toEqual([['Food', 3540, 6500]])
    expect(lines.expense[0]).toMatchObject({ categoryId: 'Food', icon: 'utensils', color: 'green' })
    expect(brief(lines.expense[0]!.children)).toEqual([
      ['Market', 500, 5500],
      ['Cafe', 3000, 1000],
      ['Food itself', 40, 0],
    ])
    const keys = [lines.expense[0]!, ...lines.expense[0]!.children].map(({ key }) => key)
    expect(new Set(keys).size).toBe(4)
  })

  it('has no line of its own where nothing sits on it', () => {
    const { lines } = reportOf([underFood('Cafe', -3000)], alone)
    expect(brief(lines.expense)).toEqual([['Food', 3000, undefined]])
    expect(brief(lines.expense[0]!.children)).toEqual([['Cafe', 3000, undefined]])
  })

  it('has nothing to open where all sits on it', () => {
    const { lines } = reportOf([of('Food', -3000)], alone)
    expect(lines.expense[0]!.children).toEqual([])
  })

  it('is listed at nothing while its children are not', () => {
    const { lines } = reportOf([underFood('Cafe', -300), underFood('Market', 300)], alone)
    expect(brief(lines.expense)).toEqual([['Food', 0, undefined]])
    expect(lines.expense[0]!.children).toHaveLength(2)
  })
})

/** What each category took in November and in December, in a usual expense of 100,000. */
const namesIn = (
  categories: Record<string, [usual: number, now: number]>,
  dates: ReportDates = compared,
) => {
  const all = Object.entries(categories)
  const rest = 100_000 - all.reduce((sum, [, [usual]]) => sum + usual, 0)
  const rows = [
    ...all.flatMap(([name, [usual, now]]) => [of(name, -usual, november), of(name, -now)]),
    of('Rent', -rest, november),
    of('Rent', -rest),
  ]
  return reportOf(rows, dates).verdict.find(({ pattern }) => pattern === 'categories')
}

describe('the last sentence of the verdict', () => {
  it('names three that took more and three that took less at most, the largest first', () => {
    expect(
      namesIn({
        Food: [10_000, 14_000],
        Home: [10_000, 19_000],
        Gifts: [0, 3000],
        Taxi: [0, 2000],
        Clothes: [9000, 7000],
        Health: [9000, 4000],
        Travel: [9000, 0],
        Pets: [9000, 8000],
      }),
    ).toMatchObject({
      pattern: 'categories',
      more: ['Home', 'Food', 'Gifts'],
      less: ['Travel', 'Health', 'Clothes'],
    })
  })

  it('skips a change under 1% of the usual expense', () => {
    expect(namesIn({ Food: [5000, 6000], Home: [5000, 5999], Taxi: [5000, 4001] })).toMatchObject({
      pattern: 'categories',
      more: ['Food'],
      less: [],
    })
  })

  it('takes the 1% of the whole usual month early in the current one', () => {
    // By the 2nd a usual month has 40, of its 4,340.
    const rows = [
      on('2026-11-01', 'Commission', -1500),
      on('2026-11-02', 'Taxi', -2500),
      on('2026-11-20', 'Rent', -430_000),
      on('2026-12-01', 'Commission', -500),
      on('2026-12-02', 'Taxi', -2500),
    ]
    const early = { ...compared, today: '2026-12-02' }
    const names = (now: ReportRow[]) =>
      reportOf(now, early).verdict.find(({ pattern }) => pattern === 'categories')
    expect(names(rows)).toBeUndefined()
    expect(names([...rows, on('2026-12-02', 'Food', -4340)])).toMatchObject({
      more: ['Food'],
      less: [],
    })
  })

  it('is left out with nothing to name, and with nothing to compare with', () => {
    expect(namesIn({ Food: [5000, 5100] })).toBeUndefined()
    expect(namesIn({ Food: [5000, 90_000] }, alone)).toBeUndefined()
    expect(reportOf([], compared).verdict).toHaveLength(2)
    // A category that never changed, beside a usual expense of nothing.
    expect(
      reportOf([of('Food', -100, november), of('Food', 100, november)], compared).verdict,
    ).toHaveLength(2)
  })

  it('comes last, and names neither an income nor the lines with no category', () => {
    const { verdict } = reportOf(
      [
        of('Salary', 90_000, income),
        noCategory(-5000),
        of('Food', -4000),
        of('Food', -1000, november),
      ],
      compared,
    )
    expect(verdict.at(-1)).toMatchObject({ pattern: 'categories', more: ['Food'], less: [] })
  })
})
