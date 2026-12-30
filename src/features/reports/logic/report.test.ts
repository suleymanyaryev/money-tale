import { describe, expect, it } from 'vitest'
import { reportOf, type ReportRow } from './report'
import { bareRow } from './row-fixture'

const spent = (amount: number, extra: Partial<ReportRow> = {}): ReportRow => ({
  ...bareRow,
  amount,
  categoryId: 'food',
  kind: 'expense',
  name: 'Food',
  icon: 'utensils',
  color: 'green',
  ...extra,
})
const earned = (amount: number, extra: Partial<ReportRow> = {}) =>
  spent(amount, { categoryId: 'salary', kind: 'income', ...extra })
const uncategorized = (amount: number) => spent(amount, { categoryId: null, kind: null })
const correction = (amount: number, rate = 1) =>
  spent(amount, { categoryId: 'correction', kind: null, rate })

/** December 2026, seen in January, in a profile that starts with it. */
const alone = {
  span: 'month',
  month: '2026-12',
  today: '2027-01-09',
  firstDate: '2026-12-01',
} as const
const amounts = (rows: ReportRow[]) => {
  const { income, expense, difference, corrections } = reportOf(rows, alone)
  return {
    income: income.amount,
    expense: expense.amount,
    difference: difference.amount,
    corrections,
  }
}

describe('the numbers of a report', () => {
  it('are income, expense and what is left', () => {
    expect(amounts([earned(530_000), spent(-300_000), spent(-42_000)])).toEqual({
      income: 530_000,
      expense: 342_000,
      difference: 188_000,
      corrections: undefined,
    })
  })

  it('are zero for no transactions', () => {
    expect(amounts([])).toEqual({
      income: 0,
      expense: 0,
      difference: 0,
      corrections: undefined,
    })
  })

  it('convert each transaction with its own rate and round each, as the search total does', () => {
    // The search counts -39,500 and -2 (1.5 rounds away from zero) for these expenses.
    const rows = [
      spent(-1000, { rate: 19.5 }),
      spent(-1000, { rate: 20 }),
      spent(-3, { rate: 0.5 }),
      earned(200, { rate: 19.5 }),
    ]
    expect(amounts(rows)).toMatchObject({
      income: 3900,
      expense: 39_502,
      difference: -35_602,
    })
  })

  it('have a refund lower the expense, below zero too', () => {
    expect(amounts([spent(-1500), spent(1200)])).toMatchObject({ income: 0, expense: 300 })
    expect(amounts([spent(1200)])).toMatchObject({ expense: -1200, difference: 1200 })
  })

  it('have an income taken back lower the income', () => {
    expect(amounts([earned(5000), earned(-700)])).toMatchObject({ income: 4300, expense: 0 })
  })

  it('have a line with no category on the side of its sign', () => {
    expect(amounts([uncategorized(-250), uncategorized(90)])).toMatchObject({
      income: 90,
      expense: 250,
    })
  })

  it('leave out the corrections, which have a sum of their own', () => {
    expect(amounts([spent(-1000), correction(-300, 2), correction(100)])).toEqual({
      income: 0,
      expense: 1000,
      difference: -1000,
      corrections: -500,
    })
  })

  it('tell corrections that cancel out from none', () => {
    expect(amounts([correction(-300), correction(300)]).corrections).toBe(0)
  })
})

const on = (date: string, amount: number) => spent(-amount, { date })

describe('the usual', () => {
  const finished = {
    span: 'month',
    month: '2026-12',
    today: '2027-01-09',
    firstDate: '2025-01-20',
  } as const

  it('is the average of the six months before, an empty month counting as zero', () => {
    const rows = [
      on('2026-06-30', 60_000),
      on('2026-07-01', 30_000),
      on('2026-09-15', 90_000),
      // October has nothing.
      on('2026-11-30', 12_000),
      earned(600_000, { date: '2026-08-05' }),
      on('2026-12-02', 40_000),
      // Before the six months.
      on('2026-05-31', 999_999),
    ]
    expect(reportOf(rows, finished)).toMatchObject({
      expense: { amount: 40_000, before: 32_000 },
      income: { amount: 0, before: 100_000 },
      difference: { amount: -40_000, before: 68_000 },
    })
  })

  it('uses only the months from the first transaction on', () => {
    const rows = [on('2026-10-20', 30_000), on('2026-11-05', 10_000), on('2026-12-02', 5000)]
    expect(reportOf(rows, { ...finished, firstDate: '2026-10-20' }).expense.before).toBe(20_000)
    // The first one may be a transfer, which is in no row.
    expect(reportOf(rows, { ...finished, firstDate: '2026-09-30' }).expense.before).toBe(13_333)
  })

  it.each(['2026-12-02', '2027-01-03', undefined])(
    'is unknown with no month before, the first transaction being on %s',
    (firstDate) => {
      const report = reportOf([on('2026-12-02', 5000)], { ...finished, firstDate })
      expect(report.expense).toEqual({ amount: 5000, before: undefined })
      expect(report.income.before).toBeUndefined()
      expect(report.difference.before).toBeUndefined()
    },
  )

  it('is zero, and not unknown, after months with nothing', () => {
    expect(reportOf([], finished).expense).toEqual({ amount: 0, before: 0 })
  })

  it('of the current month goes up to the day of today', () => {
    const rows = [
      on('2026-10-18', 6000),
      on('2026-10-19', 700_000),
      on('2026-11-01', 4000),
      on('2026-12-18', 9000),
    ]
    const report = reportOf(rows, {
      span: 'month',
      month: '2026-12',
      today: '2026-12-18',
      firstDate: '2026-10-01',
    })
    expect(report.expense).toEqual({ amount: 9000, before: 5000 })
    expect(report.comparedTo).toEqual({ to: 'usual', day: 18 })
  })

  it('takes a month shorter than the day of today to its last day', () => {
    const rows = [on('2027-01-31', 6000), on('2027-02-28', 4000), on('2027-03-31', 1)]
    const dates = { span: 'month', month: '2027-03', firstDate: '2027-01-01' } as const
    expect(reportOf(rows, { ...dates, today: '2027-03-31' }).expense.before).toBe(5000)
    expect(reportOf(rows, { ...dates, today: '2027-03-30' }).expense.before).toBe(2000)
  })

  it('of a finished month is whole, with no day', () => {
    const report = reportOf([on('2026-11-30', 600)], { ...finished, today: '2027-01-01' })
    expect(report.expense.before).toBe(100)
    expect(report.comparedTo).toEqual({ to: 'usual', day: undefined })
  })

  it('is unknown for a month that has not begun', () => {
    const rows = [on('2026-12-05', 4000), on('2027-01-02', 300)]
    const report = reportOf(rows, { ...finished, month: '2027-01', today: '2026-12-18' })
    expect(report.expense).toEqual({ amount: 300, before: undefined })
  })
})

describe('the forecast', () => {
  const dates = {
    span: 'month',
    month: '2026-12',
    today: '2026-12-18',
    firstDate: '2026-10-01',
  } as const
  const rows = [
    on('2026-10-01', 120_000),
    on('2026-10-18', 10_000),
    on('2026-10-19', 30_000),
    on('2026-10-31', 20_000),
    on('2026-11-01', 120_000),
    on('2026-11-25', 40_000),
    earned(900_000, { date: '2026-11-26' }),
    correction(-5000),
    on('2026-12-01', 130_000),
    on('2026-12-17', 50_000),
    on('2026-12-18', 6000),
  ]
  /** What the chart holds for a day of the month. */
  const dayOf = (day: number) => reportOf(rows, dates).forecast?.days[day - 1]

  it('is what is spent so far and what the rest of a usual month costs', () => {
    // 186,000 so far, and (30,000 + 20,000 + 40,000) / 2 after the 18th.
    expect(reportOf(rows, dates).forecast?.end).toEqual({ amount: 231_000, before: 170_000 })
  })

  it('has the expense so far of each day up to today', () => {
    expect(dayOf(1)).toMatchObject({ date: '2026-12-01', spent: 130_000 })
    expect(dayOf(16)).toMatchObject({ spent: 130_000 })
    expect(dayOf(18)).toMatchObject({ spent: 186_000 })
    expect(dayOf(19)?.spent).toBeUndefined()
  })

  it('goes on from today by what a usual month costs up to each day', () => {
    expect(dayOf(17)?.forecast).toBeUndefined()
    expect(dayOf(18)?.forecast).toBe(186_000)
    expect(dayOf(19)?.forecast).toBe(201_000)
    expect(dayOf(25)?.forecast).toBe(221_000)
    expect(dayOf(31)?.forecast).toBe(231_000)
    expect(dayOf(32)).toBeUndefined()
  })

  it('has the usual month of each day', () => {
    const usual = [1, 17, 18, 19, 25, 30, 31].map((day) => dayOf(day)?.usual)
    expect(usual).toEqual([120_000, 120_000, 125_000, 140_000, 160_000, 160_000, 170_000])
  })

  it('counts a day that the shown month does not have on its last one', () => {
    const february = {
      span: 'month',
      month: '2027-02',
      today: '2027-02-10',
      firstDate: '2027-01-01',
    } as const
    const before = [on('2027-01-05', 1000), on('2027-01-28', 200), on('2027-01-31', 30)]
    const { forecast } = reportOf([...before, on('2027-02-03', 5000)], february)
    expect(forecast?.end).toEqual({ amount: 5230, before: 1230 })
    expect(forecast?.days).toHaveLength(28)
    expect(forecast?.days.at(-1)).toMatchObject({ forecast: 5230, usual: 1230 })
    expect(forecast?.days.at(-2)).toMatchObject({ forecast: 5000, usual: 1000 })
  })

  it('has a refund lower it', () => {
    const refund = spent(16_000, { date: '2026-12-18' })
    expect(reportOf([...rows, refund], dates).forecast?.end.amount).toBe(215_000)
  })

  it('is on the current month only, and only with a month before', () => {
    expect(reportOf(rows, { ...dates, today: '2027-01-01' }).forecast).toBeUndefined()
    expect(reportOf(rows, { ...dates, month: '2027-01' }).forecast).toBeUndefined()
    expect(reportOf(rows, { ...dates, firstDate: '2026-12-01' }).forecast).toBeUndefined()
  })
})

describe('a transaction dated after today', () => {
  const dates = {
    span: 'month',
    month: '2026-12',
    today: '2026-12-18',
    firstDate: '2026-10-01',
  } as const
  const rows = [on('2026-11-01', 120_000), on('2026-12-18', 6000), earned(100)]
  const later = [
    on('2026-12-19', 70_000),
    earned(500, { date: '2026-12-31' }),
    { ...correction(-300), date: '2026-12-20' },
  ]

  it('is in no number of the current month', () => {
    expect(reportOf([...rows, ...later], dates)).toEqual(reportOf(rows, dates))
  })

  it('counts in a month that has not begun', () => {
    const report = reportOf([...rows, on('2027-01-02', 300)], { ...dates, month: '2027-01' })
    expect(report.expense).toEqual({ amount: 300, before: undefined })
  })
})

describe('the verdict', () => {
  const dates = {
    span: 'month',
    month: '2026-12',
    today: '2027-01-09',
    firstDate: '2026-11-01',
  } as const
  const verdictOf = (
    now: number,
    usual: number,
    extra: Partial<Record<'today' | 'firstDate', string>> = {},
  ) =>
    reportOf(
      [
        spent(-now),
        earned(530_000),
        spent(-usual, { date: '2026-11-10' }),
        earned(1, { date: '2026-11-10' }),
      ],
      { ...dates, ...extra },
    ).verdict

  const comparedTo = { to: 'usual', day: undefined }

  it('of a finished month says what was spent, earned and left, then how spending compares', () => {
    expect(verdictOf(460_000, 430_000)).toEqual([
      {
        pattern: 'totals',
        soFar: false,
        expense: 460_000,
        income: 530_000,
        difference: 70_000,
      },
      { pattern: 'comparison', change: { by: 30_000, isAboutSame: false }, comparedTo },
      { pattern: 'categories', more: ['Food'], less: [], comparedTo },
    ])
  })

  it('of the current month leads with where it ends, in place of how the spending compares', () => {
    expect(verdictOf(300_000, 430_000, { today: '2026-12-18' })).toMatchObject([
      { pattern: 'forecast', end: 300_000, change: { by: -130_000, isAboutSame: false } },
      { pattern: 'totals', soFar: true, expense: 300_000 },
      { pattern: 'categories', more: [], less: ['Food'] },
    ])
    expect(verdictOf(105_000, 100_000, { today: '2026-12-18' })[0]).toMatchObject({
      change: { by: 5000, isAboutSame: true },
    })
  })

  it.each([
    [105_000, true],
    [95_000, true],
    [105_001, false],
    [94_999, false],
  ])('calls %i beside a usual of 100,000 about as usual: %s', (now, isAboutSame) => {
    expect(verdictOf(now, 100_000)[1]).toMatchObject({ change: { isAboutSame } })
  })

  it('calls nothing beside a usual of nothing as usual, and anything more', () => {
    expect(verdictOf(0, 0)[1]).toMatchObject({ change: { by: 0, isAboutSame: true } })
    expect(verdictOf(500, 0)[1]).toMatchObject({ change: { by: 500, isAboutSame: false } })
  })

  it('has no comparing sentence with nothing to compare with', () => {
    expect(verdictOf(1000, 0, { firstDate: '2026-12-01' })).toMatchObject([
      { pattern: 'totals', soFar: false },
    ])
    expect(verdictOf(1000, 0, { firstDate: '2026-12-01', today: '2026-12-18' })).toMatchObject([
      { pattern: 'totals', soFar: true },
    ])
  })
})

describe('a year', () => {
  const dates = { span: 'year', year: 2026, today: '2027-01-09', firstDate: '2025-03-01' } as const
  const current = { ...dates, today: '2026-06-18' } as const
  const rows = [
    on('2025-03-01', 70_000),
    on('2025-06-18', 20_000),
    on('2025-06-19', 5000),
    on('2025-12-31', 30_000),
    earned(400_000, { date: '2025-06-01' }),
    on('2026-01-01', 90_000),
    on('2026-06-18', 60_000),
    correction(-300),
  ]

  it('that is over is set beside the whole year before', () => {
    const report = reportOf([...rows, on('2026-12-31', 10_000)], dates)
    expect(report).toMatchObject({
      income: { amount: 0, before: 400_000 },
      expense: { amount: 160_000, before: 125_000 },
      difference: { amount: -160_000, before: 275_000 },
      corrections: -300,
      comparedTo: { to: 'year', year: 2025, lastDate: undefined },
    })
    expect(report.lines.expense).toMatchObject([{ name: 'Food', amount: 160_000, before: 125_000 }])
    expect(report.verdict).toMatchObject([
      { pattern: 'totals', year: 2026, soFar: false, expense: 160_000 },
      { pattern: 'comparison', change: { by: 35_000, isAboutSame: false } },
      { pattern: 'categories', more: ['Food'], less: [] },
    ])
  })

  it('that is not over is set beside the year before up to the same day', () => {
    const report = reportOf(rows, current)
    expect(report.expense).toEqual({ amount: 150_000, before: 90_000 })
    expect(report.comparedTo).toEqual({ to: 'year', year: 2025, lastDate: '2025-06-18' })
    expect(report.verdict[0]).toMatchObject({ pattern: 'totals', year: 2026, soFar: true })
  })

  it('has no number of what is dated after today, while it is not over', () => {
    const later = [on('2026-06-19', 700), on('2026-11-02', 800)]
    expect(reportOf([...rows, ...later], current)).toEqual(reportOf(rows, current))
  })

  it.each(['2026-06-18', '2027-01-09'])(
    'has no comparison where the year before has nothing, on %s',
    (today) => {
      const report = reportOf(
        [
          on('2026-01-01', 100),
          spent(-900, { date: '2026-02-01', categoryId: 'home', name: 'Home' }),
        ],
        { ...dates, today },
      )
      expect(report.expense).toEqual({ amount: 1000, before: undefined })
      expect(report.comparedTo).toBeUndefined()
      expect(report.lines.expense.map(({ name }) => name)).toEqual(['Home', 'Food'])
      expect(report.verdict).toHaveLength(1)
    },
  )

  it('has no comparison where the year before has only corrections', () => {
    const report = reportOf(
      [
        { ...correction(5000), date: '2025-12-20' },
        on('2026-03-01', 460_000),
        spent(-900_000, { date: '2026-03-02', categoryId: 'home', name: 'Home' }),
      ],
      dates,
    )
    expect(report.expense).toEqual({ amount: 1_360_000, before: undefined })
    expect(report.comparedTo).toBeUndefined()
    expect(report.lines.expense.map(({ name }) => name)).toEqual(['Home', 'Food'])
  })

  it('has no comparison where the year before begins only after the same day', () => {
    expect(
      reportOf([on('2025-11-01', 500), on('2026-01-05', 100)], current).comparedTo,
    ).toBeUndefined()
  })

  it('that has not begun has its numbers and no comparison', () => {
    const report = reportOf([...rows, on('2027-02-01', 300)], { ...current, year: 2027 })
    expect(report.expense).toEqual({ amount: 300, before: undefined })
  })

  it('has no forecast', () => {
    expect(reportOf(rows, current).forecast).toBeUndefined()
  })
})

describe('all time', () => {
  const dates = { span: 'all', today: '2026-06-18', firstDate: '2024-01-01' } as const
  const rows = [
    on('2024-01-01', 200),
    spent(-900, { date: '2025-12-31', categoryId: 'home', name: 'Home' }),
    earned(5000, { date: '2026-06-18' }),
    correction(-300),
  ]

  it('has every transaction and no comparison, the largest category first', () => {
    const report = reportOf(rows, dates)
    expect(report).toMatchObject({
      income: { amount: 5000, before: undefined },
      expense: { amount: 1100, before: undefined },
      difference: { amount: 3900, before: undefined },
      corrections: -300,
      comparedTo: undefined,
      forecast: undefined,
    })
    expect(report.lines.expense.map(({ name }) => name)).toEqual(['Home', 'Food'])
    expect(report.verdict).toEqual([
      { pattern: 'totals', soFar: false, expense: 1100, income: 5000, difference: 3900 },
    ])
  })

  it('also has what is dated after today, as the search of an event does', () => {
    expect(reportOf([...rows, on('2026-07-01', 40)], dates).expense.amount).toBe(1140)
  })
})
