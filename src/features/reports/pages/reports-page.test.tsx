import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import type { RateList } from '@/shared/money/list-rate'
import { useReportsCommands } from '../commands'
import type { MonthBarsChart } from '../components/month-bars-chart'
import type { WalletsChart } from '../components/wallets-chart'
import type { ReportRow } from '../logic/report'
import { bareRow } from '../logic/row-fixture'
import type { WalletBalance } from '../logic/wallet-totals'
import { useOpenParents } from '../stores/open-parents'
import { readSearch } from '../utils/read-search'
import { ReportsPage } from './reports-page'

/** With what the reports only filter by. */
interface StoredRow extends ReportRow {
  personId?: string
}
interface Read {
  first: string
  last: string
  filters: { field: string; value: string }[]
}

/** What the profile holds, and which of the reads have not answered their last query. */
const useStored = create<{
  rows: StoredRow[]
  /** The date of the first transaction. */
  first: { date: string }[]
  balances: WalletBalance[]
  rates: RateList['entries']
  late: boolean
  /** The read of the months that only the bars show. */
  olderLate: boolean
  firstLate: boolean
  balancesLate: boolean
  ratesLate: boolean
  /** The lists of names that the filters are looked up in. */
  listsLate: boolean
  categoriesLate: boolean
}>(() => ({
  rows: [],
  first: [],
  balances: [],
  rates: [],
  late: false,
  olderLate: false,
  firstLate: false,
  balancesLate: false,
  ratesLate: false,
  listsLate: false,
  categoriesLate: false,
}))
const answered = vi.hoisted((): { rows: unknown; read: unknown } => ({
  rows: undefined,
  /** The last query. */
  read: undefined,
}))
const goToTransaction = vi.hoisted(() => vi.fn())
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/reports', () => ({
  reportRowsQuery: (first: string, last: string, filters: Read['filters']) => ({
    first,
    last,
    filters,
  }),
  firstTransactionQuery: 'first transaction',
  walletBalancesQuery: 'wallet balances',
}))

// How the filters find is tested in src/db. Here it only has to be plausible.
const isMatch =
  (row: StoredRow) =>
  ({ field, value }: { field: string; value: string }) =>
    field === 'text'
      ? Boolean(row.note?.includes(value))
      : [
          row.itemId,
          row.parentItemId,
          row.shopId,
          row.categoryId,
          row.walletId,
          row.personId,
        ].includes(value)

vi.mock('@/db/use-live-query', async () => {
  const { categoriesQuery } = await import('@/db/categories')
  const { itemsQuery } = await import('@/db/items')
  const { peopleQuery } = await import('@/db/people')
  const { ratesQuery } = await import('@/db/rates')
  const { shopsQuery } = await import('@/db/shops')
  const { walletNamesQuery } = await import('@/db/wallets')
  return {
    // The rows of the last query stay until the new one is answered, as in the app.
    useLiveAnswer: (query: Read | undefined) => {
      const { rows, late, olderLate } = useStored()
      if (!query) {
        return { rows: undefined, isCurrent: true }
      }
      const { first, last, filters } = query
      answered.read = query
      const fields = Object.values(Object.groupBy(filters, ({ field }) => field))
      const read = rows.filter(
        (stored) =>
          stored.date >= first &&
          stored.date <= last &&
          fields.every((anyOf) => anyOf!.some(isMatch(stored))),
      )
      // Five months, where the report reads seven.
      if (Number(last.slice(5, 7)) - Number(first.slice(5, 7)) === 4) {
        return { rows: olderLate ? undefined : read, isCurrent: !olderLate }
      }
      if (!late) {
        answered.rows = read
      }
      return { rows: answered.rows, isCurrent: !late }
    },
    useLiveQuery: (query: unknown) => {
      const {
        first,
        firstLate,
        balances,
        balancesLate,
        rates,
        ratesLate,
        listsLate,
        categoriesLate,
      } = useStored()
      switch (query) {
        case 'first transaction': {
          return firstLate ? undefined : first
        }
        case 'wallet balances': {
          return balancesLate ? undefined : balances
        }
        case ratesQuery: {
          return ratesLate ? undefined : rates
        }
        case categoriesQuery: {
          return categoriesLate ? undefined : storedCategories
        }
        case itemsQuery: {
          return listsLate ? undefined : storedItems
        }
        case peopleQuery: {
          return [{ id: 'wife', name: 'Wife' }]
        }
        case shopsQuery: {
          return [{ id: 'bazaar', name: 'Bazaar' }]
        }
        case walletNamesQuery: {
          return [{ id: 'cash', name: 'Cash' }]
        }
        default: {
          return []
        }
      }
    },
  }
})
// happy-dom gives no size to draw a chart in.
vi.mock('../components/forecast-chart', () => ({ ForecastChart: () => null }))
vi.mock('../components/wallets-chart', () => ({
  WalletsChart: ({ points, onChooseMonth }: ComponentProps<typeof WalletsChart>) => (
    <div>
      {points.map(({ month }) => (
        <button key={month} type="button" tabIndex={-1} onClick={() => onChooseMonth(month)}>
          End of {month}
        </button>
      ))}
    </div>
  ),
}))
vi.mock('../components/month-bars-chart', () => ({
  MonthBarsChart: ({ bars, onChooseMonth }: ComponentProps<typeof MonthBarsChart>) => (
    <div role="application">
      {bars.months.map(({ month, amount }) => (
        <button key={month} type="button" onClick={() => onChooseMonth(month)}>
          {month}: {amount}
        </button>
      ))}
    </div>
  ),
}))
vi.mock('@/features/transactions/utils/go-to-transaction', () => ({ goToTransaction }))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const storedCategories = [
  { id: 'expense', name: 'Food', kind: 'expense', parentId: null },
  { id: 'income', name: 'Salary', kind: 'income', parentId: null },
  { id: 'home', name: 'Home', kind: 'expense', parentId: null },
  { id: 'Rent', name: 'Rent', kind: 'expense', parentId: 'home' },
].map((category) => ({ ...category, icon: 'house', color: 'blue' }))

const storedItems = [
  { id: 'meat', name: 'Meat', parentId: null },
  { id: 'beef', name: 'Beef', parentId: 'meat' },
  { id: 'lamb', name: 'Lamb', parentId: 'meat' },
  { id: 'bread', name: 'Bread', parentId: null },
]

const balance = (
  month: string,
  amount: number,
  currency: WalletBalance['currency'] = 'TMT',
): WalletBalance => ({ walletId: currency, currency, openingBalance: 0, month, balance: amount })

const row = (
  date: string,
  amount: number,
  kind: ReportRow['kind'],
  categoryId: string | null = kind,
): ReportRow => ({
  ...bareRow,
  id: `${date}_${amount}`,
  date,
  amount,
  categoryId,
  kind,
  name: categoryId === 'expense' ? 'Food' : 'Salary',
  icon: 'banknote',
  color: 'green',
})
/** An expense of a category under Home, or of Home itself. */
const home = (date: string, amount: number, child?: string): ReportRow => ({
  ...row(date, amount, 'expense', child ?? 'home'),
  name: child ?? 'Home',
  ...(child && { parentId: 'home', parentName: 'Home', parentIcon: 'house' }),
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 12) })
  answered.rows = undefined
  goToTransaction.mockClear()
  useCommandStore.setState({ groups: new Map(), armed: false })
  useOpenParents.setState({ open: new Set() })
  useStored.setState({
    late: false,
    olderLate: false,
    firstLate: false,
    balancesLate: false,
    ratesLate: false,
    listsLate: false,
    categoriesLate: false,
    balances: [balance('2026-01', 10_000), balance('2026-11', 25_050), balance('2026-12', 20_000)],
    rates: [],
    first: [{ date: '2026-11-01' }],
    rows: [
      row('2026-12-05', 530_000, 'income'),
      row('2026-12-06', -342_050, 'expense'),
      row('2026-11-18', -100_000, 'expense'),
      row('2026-11-19', -20_000, 'expense'),
      row('2026-11-20', -2500, null, 'correction'),
    ],
  })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

async function open(...entries: string[]) {
  const root = createRootRoute({
    component: function Root() {
      useReportsCommands()
      usePaneCommands()
      useShortcutListener(router.state.location.pathname)
      return <Outlet />
    },
  })
  const page = (path: string) => createRoute({ getParentRoute: () => root, path })
  const router = createRouter({
    routeTree: root.addChildren([
      page('/'),
      createRoute({
        getParentRoute: () => root,
        path: '/reports',
        validateSearch: readSearch,
        component: ReportsPage,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: entries }),
  })
  render(<RouterProvider router={router} />)
  await router.load()
  return router
}

const arm = '{Control>}b{/Control}'
const heading = (name: string) => screen.findByRole('heading', { name })
/** What the card says of each number: it, its usual and the change. */
function lines() {
  const byName: Record<string, string[]> = {}
  let name = ''
  const parts = screen.getAllByText((_, part) => Boolean(part?.matches('dt, dd')))
  for (const { tagName, textContent } of parts) {
    if (tagName === 'DT') {
      name = textContent
      byName[name] = []
    } else {
      byName[name]!.push(textContent)
    }
  }
  return byName
}
/** The numbers of the card, by their names. */
const numbers = () =>
  Object.fromEntries(Object.entries(lines()).map(([name, [amount]]) => [name, amount]))
const verdict = () => screen.getByRole('region', { name: 'Verdict' }).textContent
const nothing = { Income: '', Expense: '', Difference: '' }

it('opens on the current month, with its numbers in whole units', async () => {
  await open('/reports')
  expect(await heading('December 2026')).toBeTruthy()
  expect(numbers()).toEqual({ Income: '5,300', Expense: '3,421', Difference: '+1,880' })
})

it('shows zeros for a month with nothing', async () => {
  await open('/reports?month=2026-05')
  await heading('May 2026')
  expect(numbers()).toEqual({ Income: '0', Expense: '0', Difference: '0' })
})

describe('the comparison', () => {
  it('sets the current month beside the usual up to today', async () => {
    await open('/reports')
    await heading('December 2026')
    // On the card and above the list.
    expect(screen.getAllByText('usual by day 18')).toHaveLength(2)
    expect(lines()).toEqual({
      Income: ['5,300', 'usual 0', '+5,300'],
      Expense: ['3,421', 'usual 1,000', '+2,421'],
      Difference: ['+1,880', 'usual −1,000', '+2,880'],
    })
    expect(verdict()).toBe(
      'On the way to about 3,621 this month, 2,421 more than usual. ' +
        'So far you spent 3,421 and earned 5,300, which leaves +1,880. Food took more than usual.',
    )
  })

  it('sets a finished month beside whole months', async () => {
    vi.setSystemTime(new Date(2027, 0, 9, 12))
    await open('/reports?month=2026-12')
    await heading('December 2026')
    expect(screen.queryByText(/by day/)).toBeNull()
    expect(lines().Expense).toEqual(['3,421', 'usual 1,200', '+2,221'])
    expect(verdict()).toBe(
      'You spent 3,421 and earned 5,300, which leaves +1,880. ' +
        'Spending was 2,221 more than usual. Food took more than usual.',
    )
  })

  it('is left out of the first month, in the card and in the verdict', async () => {
    await open('/reports?month=2026-11')
    await heading('November 2026')
    expect(lines()).toEqual({ Income: ['0'], Expense: ['1,200'], Difference: ['−1,200'] })
    expect(verdict()).toBe('You spent 1,200 and earned 0, which leaves −1,200.')
  })
})

/** The rows of both lists as they are read, one text for each. */
const changeRows = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.matches('[aria-pressed]'))
    .map(({ textContent }) => textContent)
const isAt = (name: RegExp) => screen.getByRole('button', { name }).matches(':focus')
const store = (...more: StoredRow[]) =>
  useStored.setState(({ rows: stored }) => ({ rows: [...stored, ...more] }))

describe('what changed', () => {
  const homes = [
    home('2026-12-07', -90_000, 'Rent'),
    home('2026-12-07', -4000, 'Repairs'),
    home('2026-12-08', -1000),
    home('2026-11-07', -100_000, 'Rent'),
  ]

  it('lists each category with its amount, usual and change, the income under its own heading', async () => {
    store(...homes)
    await open('/reports')
    await heading('What changed')
    expect(screen.getByRole('list', { name: 'What changed' }).textContent).toContain('Food')
    expect(screen.getByRole('list', { name: 'Income' }).textContent).toContain('Salary')
    expect(changeRows()).toEqual([
      'Food 3,421 usual 1,000 +2,421',
      'Home 950 usual 1,000 −50',
      'Salary 5,300 usual 0 +5,300',
    ])
  })

  it('shows the amounts alone where there is nothing to compare with', async () => {
    store(...homes)
    await open('/reports?month=2026-11')
    await heading('What changed')
    expect(changeRows()).toEqual(['Food 1,200', 'Home 1,000'])
    expect(screen.queryByRole('list', { name: 'Income' })).toBeNull()
  })

  it('is walked with up and down through both lists, and is one Tab stop', async () => {
    const user = userEvent.setup()
    store(...homes)
    await open('/reports')
    await heading('What changed')
    screen.getByRole('textbox', { name: 'Search' }).focus()
    await user.keyboard('{Tab}')
    expect(isAt(/^Food/)).toBe(true)
    await user.keyboard('{ArrowUp}{ArrowDown}{ArrowDown}')
    expect(isAt(/^Salary/)).toBe(true)
    await user.keyboard('{ArrowDown}{ArrowUp}')
    expect(isAt(/^Home/)).toBe(true)
    await user.keyboard('{Shift>}{Tab}{/Shift}{Tab}')
    expect(isAt(/^Home/)).toBe(true)
  })

  it('opens a parent with right and closes it with left, on it or on a child', async () => {
    const user = userEvent.setup()
    store(...homes)
    const router = await open('/reports')
    await heading('What changed')
    const parent = () => screen.getByRole('button', { name: /^Home \d/ })
    act(() => parent().focus())
    expect(parent().getAttribute('aria-expanded')).toBe('false')

    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(parent().getAttribute('aria-expanded')).toBe('true')
    expect(changeRows()).toEqual([
      'Food 3,421 usual 1,000 +2,421',
      'Home 950 usual 1,000 −50',
      'Rent 900 usual 1,000 −100',
      'Repairs 40 usual 0 +40',
      'Home itself 10 usual 0 +10',
      'Salary 5,300 usual 0 +5,300',
    ])
    expect(router.state.location.searchStr).toBe('')

    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(isAt(/^Repairs/)).toBe(true)
    await user.keyboard('{ArrowLeft}')
    expect(isAt(/^Home/)).toBe(true)
    expect(changeRows()).toHaveLength(3)

    await user.keyboard('{ArrowRight}{ArrowLeft}')
    expect(changeRows()).toHaveLength(3)
    // Nothing is under it.
    await user.keyboard('{ArrowUp}{ArrowRight}')
    expect(changeRows()).toHaveLength(3)
    expect(screen.getByRole('button', { name: /^Food/ }).matches('[aria-expanded]')).toBe(false)
  })

  it('opens and closes a parent with its arrow, which leaves the keyboard on the row', async () => {
    const user = userEvent.setup()
    store(...homes)
    await open('/reports')
    await heading('What changed')
    await user.click(screen.getByRole('button', { name: 'Open Home' }))
    expect(changeRows()).toHaveLength(6)
    expect(isAt(/^Home \d/)).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Close Home' }))
    expect(changeRows()).toHaveLength(3)
  })

  it('keeps a parent open, and the keyboard on its row, through a step', async () => {
    const user = userEvent.setup()
    store(...homes)
    await open('/reports')
    await heading('What changed')
    act(() => screen.getByRole('button', { name: /^Home/ }).focus())
    await user.keyboard('{ArrowRight}')
    act(() => useStored.setState({ late: true }))
    await user.keyboard(`${arm}[[`)
    await heading('November 2026')
    // The names stay for the keyboard, with no number of the month before.
    expect(changeRows().join(' ')).not.toMatch(/\d/)
    expect(isAt(/^Home$/)).toBe(true)

    act(() => useStored.setState({ late: false }))
    expect(changeRows()).toEqual(['Food 1,200', 'Home 1,000', 'Rent 1,000'])
    expect(isAt(/^Home/)).toBe(true)
  })

  it('shows nothing before the first answer', async () => {
    useStored.setState({ late: true })
    await open('/reports')
    await heading('December 2026')
    expect(screen.queryByRole('heading', { name: 'What changed' })).toBeNull()
    act(() => useStored.setState({ late: false }))
    expect(changeRows()).toHaveLength(2)
  })
})

const pane = () => screen.queryByRole('region', { name: 'Category' })
const inPane = () => within(pane()!)
const paneTitle = () => inPane().getByRole('heading', { level: 2 })
/** The rows of a list of the pane, one text for each. */
const paneRows = (name: string) =>
  within(inPane().getByRole('list', { name }))
    .getAllByRole('button')
    .map(({ textContent }) => textContent)
const isOn = (name: string | RegExp) => inPane().getByRole('button', { name }).matches(':focus')
const categoryRow = (name: RegExp) =>
  within(screen.getByRole('list', { name: 'What changed' })).getByRole('button', { name })

describe('the chosen category', () => {
  const meat = { itemId: 'meat', itemName: 'Meat' }
  const bazaar = { shopId: 'bazaar', shopName: 'Bazaar' }
  const more = [
    { ...row('2026-12-10', -5000, 'expense'), ...meat, ...bazaar },
    { ...row('2026-12-12', 1000, 'expense'), ...meat, note: 'one was bad' },
    { ...row('2026-12-17', -300, 'expense'), note: 'tea', currency: 'USD', rate: 19.5 } as const,
    { ...row('2026-02-03', -7700, 'expense') },
  ]

  it('opens with Enter, which takes the keyboard to it and puts it in the address', async () => {
    const user = userEvent.setup()
    store(...more)
    const router = await open('/', '/reports')
    await heading('What changed')
    expect(pane()).toBeNull()
    act(() => categoryRow(/^Food/).focus())
    await user.keyboard('{Enter}')

    await waitFor(() => expect(paneTitle().matches(':focus')).toBe(true))
    expect(paneTitle().textContent).toBe('Food')
    // 3,420.50 and 50, less 10 back, and 3 dollars at 19.5.
    expect(pane()!.textContent).toContain('3,519 usual 1,000 by day 18 +2,519')
    expect(categoryRow(/^Food/).matches('[aria-pressed="true"]')).toBe(true)
    expect(router.state.location.search).toEqual({ chosen: 'expense' })
    // The same report still, so Back leaves the page.
    act(() => router.history.back())
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('opens with a click, which leaves the keyboard on the row, and closes with its button', async () => {
    const user = userEvent.setup()
    const router = await open('/reports')
    await heading('What changed')
    await user.click(categoryRow(/^Food/))
    await waitFor(() => expect(pane()).toBeTruthy())
    expect(categoryRow(/^Food/).matches(':focus')).toBe(true)
    await user.click(screen.getByRole('button', { name: /^Salary/ }))
    await waitFor(() => expect(paneTitle().textContent).toBe('Salary'))
    await user.click(screen.getByRole('button', { name: 'Close the category' }))
    await waitFor(() => expect(pane()).toBeNull())
    expect(router.state.location.search).toEqual({})
  })

  it('shows its items, its shops and its transactions, each in its own currency', async () => {
    store(...more)
    await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    expect(paneRows('Items')).toEqual(['Meat 40', 'None 3,479'])
    expect(paneRows('Shops')).toEqual(['Bazaar 50', 'None 3,469'])
    expect(paneRows('Transactions')).toEqual([
      '6 Dec Food −3,420.50 TMT',
      '10 Dec Meat · Bazaar −50.00 TMT',
      '12 Dec Meat +10.00 TMT',
      '17 Dec tea −3.00 USD',
    ])
  })

  it('leaves out the lists that no line has a name for', async () => {
    await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    expect(inPane().queryByRole('list', { name: 'Items' })).toBeNull()
    expect(inPane().queryByRole('list', { name: 'Shops' })).toBeNull()
    expect(paneRows('Transactions')).toHaveLength(1)
  })

  it('walks its lists with up and down as one Tab stop, and opens a transaction with Enter', async () => {
    const user = userEvent.setup()
    store(...more)
    await open('/reports')
    await heading('What changed')
    act(() => categoryRow(/^Food/).focus())
    await user.keyboard('{Enter}')
    await waitFor(() => expect(paneTitle().matches(':focus')).toBe(true))

    await user.keyboard('{ArrowDown}')
    expect(isOn('Meat 40')).toBe(true)
    await user.keyboard('{ArrowDown>4/}')
    expect(isOn(/^6 Dec/)).toBe(true)
    await user.keyboard('{ArrowUp}')
    expect(isOn('None 3,469')).toBe(true)
    await user.keyboard('{Tab}')
    expect(isOn('None 3,469')).toBe(false)
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(isOn('None 3,469')).toBe(true)

    await user.keyboard('{Enter}')
    expect(goToTransaction).not.toHaveBeenCalled()
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(goToTransaction).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      expect.objectContaining({ id: '2026-12-10_-5000', date: '2026-12-10', walletId: 'cash' }),
    )
  })

  it('has a bar for each of 12 months, also those before the seven of the report', async () => {
    store(...more)
    await open('/reports?chosen=expense')
    expect(await screen.findByRole('button', { name: '2026-02: 7700' })).toBeTruthy()
    const months = within(screen.getByRole('application')).getAllByRole('button')
    expect(months.map(({ textContent }) => textContent)).toHaveLength(12)
    expect(months.at(-1)!.textContent).toBe('2026-12: 351900')
    expect(inPane().getByText(/^usual month/).textContent).toBe('usual month 1,200')
  })

  it('moves the report to the month of a bar with the category still chosen, and Back returns', async () => {
    const user = userEvent.setup()
    store(...more)
    const router = await open('/reports?chosen=expense')
    await user.click(await screen.findByRole('button', { name: '2026-02: 7700' }))
    await heading('February 2026')
    expect(router.state.location.search).toEqual({ month: '2026-02', chosen: 'expense' })
    expect(paneRows('Transactions')).toEqual(['3 Feb Food −77.00 TMT'])
    act(() => router.history.back())
    await heading('December 2026')
    expect(paneTitle().textContent).toBe('Food')
  })

  it('stays with zero in a month that has nothing of it', async () => {
    const user = userEvent.setup()
    await open('/reports?chosen=expense&month=2026-09')
    await heading('September 2026')
    expect(pane()!.textContent).toContain('Food0')
    expect(inPane().queryByRole('list', { name: 'Transactions' })).toBeNull()
    await user.keyboard(`${arm}]`)
    await heading('October 2026')
    expect(paneTitle().textContent).toBe('Food')
  })

  it.each(['gone', '', '["expense"]', 'gone-itself'])(
    'is none for %j in the address',
    async (key) => {
      await open(`/reports?chosen=${key}`)
      await heading('What changed')
      expect(pane()).toBeNull()
    },
  )

  it('is one with no category, by its side', async () => {
    store({ ...bareRow, id: 'out', amount: -4500 }, { ...bareRow, id: 'in', amount: 6600 })
    await open('/reports?chosen=none-income')
    await screen.findByRole('region', { name: 'Category' })
    expect(paneTitle().textContent).toBe('No category')
    expect(paneRows('Transactions')).toEqual(['10 Dec No category +66.00 TMT'])
  })

  it('shows its name with no number until the rows are read', async () => {
    useStored.setState({ late: true })
    await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    expect(pane()!.textContent).toBe(' ReportsFood 12 months')
    act(() => useStored.setState({ late: false }))
    expect(pane()!.textContent).toContain('3,421 usual 1,000')
  })

  it('shows with the lists at once, never the lists alone before the categories are read', async () => {
    useStored.setState({ categoriesLate: true })
    await open('/reports?chosen=expense')
    // On a phone the lists would go away again under the category, with the keyboard.
    expect(screen.queryByRole('region')).toBeNull()

    act(() => useStored.setState({ categoriesLate: false }))
    expect(paneTitle().textContent).toBe('Food')
    expect(screen.getByRole('region', { name: 'Reports' }).matches(':focus')).toBe(true)
  })

  it('waits for no categories where none is chosen', async () => {
    useStored.setState({ categoriesLate: true })
    await open('/reports')
    await heading('December 2026')
    expect(numbers().Expense).toBe('3,421')
  })

  it('has no bars, and all the rest, until the months before are read', async () => {
    useStored.setState({ olderLate: true })
    await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    expect(paneRows('Transactions')).toHaveLength(1)
    expect(screen.queryByRole('application')).toBeNull()
    act(() => useStored.setState({ olderLate: false }))
    expect(await screen.findByRole('application')).toBeTruthy()
  })

  it('keeps its chart, and the keyboard in it, while another month is read', async () => {
    const user = userEvent.setup()
    await open('/reports?chosen=expense')
    const november = await screen.findByRole('button', { name: /^2026-11/ })
    act(() => useStored.setState({ late: true, olderLate: true }))
    await user.click(november)
    await heading('November 2026')
    expect(november.matches(':focus')).toBe(true)
    expect(pane()!.textContent).not.toContain('3,421')
    act(() => useStored.setState({ late: false, olderLate: false }))
    expect(november.matches(':focus')).toBe(true)
    expect(pane()!.textContent).toContain('1,200')
    expect(paneRows('Transactions')).toHaveLength(2)
  })

  it('is the second pane, which its number goes to and from', async () => {
    const user = userEvent.setup()
    await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    await user.keyboard(`${arm}2`)
    expect(paneTitle().matches(':focus')).toBe(true)
    await user.keyboard(`${arm}1`)
    expect(screen.getByRole('region', { name: 'Reports' }).matches(':focus')).toBe(true)
  })
})

const forecastCard = () => screen.queryByRole('heading', { name: 'Where it ends' })

describe('where the month ends', () => {
  it('has a card on the current month in whole units', async () => {
    await open('/reports')
    await heading('December 2026')
    expect(forecastCard()).toBeTruthy()
    expect(screen.getByText(/^About/).textContent).toBe(
      'About 3,621 by the end of the month, usual 1,200',
    )
  })

  it('has no card on a past month', async () => {
    const user = userEvent.setup()
    await open('/reports')
    await heading('December 2026')
    await user.keyboard(`${arm}[[`)
    await heading('November 2026')
    expect(forecastCard()).toBeNull()
  })

  it('has no card with no month before, and the verdict no forecast', async () => {
    useStored.setState({ first: [{ date: '2026-12-05' }] })
    await open('/reports')
    await heading('December 2026')
    expect(forecastCard()).toBeNull()
    expect(verdict()).toBe('So far you spent 3,421 and earned 5,300, which leaves +1,880.')
  })

  it('shows no number in the card until the rows are read', async () => {
    useStored.setState({ late: true })
    await open('/reports')
    await heading('December 2026')
    expect(forecastCard()).toBeTruthy()
    expect(screen.queryByText(/^About/)).toBeNull()

    act(() => useStored.setState({ late: false }))
    expect(screen.getByText(/^About/)).toBeTruthy()
  })
})

const walletsCard = () => screen.getByRole('region', { name: 'What I have' }).textContent
const total = () => screen.getByText(/in all wallets/).textContent

describe('what I have', () => {
  it('has the total of today, and how it changed since the first charted month', async () => {
    await open('/reports')
    await heading('December 2026')
    expect(total()).toBe('200 in all wallets, +100 since the end of Jan 2026')
  })

  it('has the total at the end of a past month', async () => {
    await open('/reports?month=2026-11')
    await heading('November 2026')
    expect(total()).toBe(
      '251 in all wallets at the end of Nov 2026, +251 since the end of Dec 2025',
    )
  })

  it.each([
    ['a month', '/reports?month=2026-12&chosen=expense', 'December 2026'],
    ['a year', '/reports?span=year&year=2026&chosen=expense', '2026'],
    ['all time', '/reports?span=all&chosen=expense', 'All time'],
  ])('moves the report from %s to a chosen month, and Back returns', async (_, path, title) => {
    const user = userEvent.setup()
    const router = await open(path)
    await heading(title)
    await user.click(await screen.findByRole('button', { name: 'End of 2026-11' }))
    await heading('November 2026')
    expect(router.state.location.search).toEqual({ month: '2026-11', chosen: 'expense' })
    expect(numbers().Expense).toBe('1,200')
    act(() => router.history.back())
    expect(await heading(title)).toBeTruthy()
  })

  it('stays at today for a month that has not begun', async () => {
    await open('/reports?month=2027-03')
    await heading('March 2027')
    expect(total()).toBe('200 in all wallets, +100 since the end of Jan 2026')
  })

  it('names a currency that is left out, and up to when', async () => {
    useStored.setState({
      balances: [
        balance('2026-01', 10_000),
        balance('2026-02', 100, 'USD'),
        balance('2026-12', 100, 'GBP'),
      ],
      rates: [{ currency: 'USD', rate: 20, startDate: '2026-06-01' }],
    })
    await open('/reports')
    await heading('December 2026')
    expect(total()).toBe('120 in all wallets, +20 since the end of Jan 2026')
    expect(walletsCard()).toContain('USD up to May 2026, GBP not included, no rate. Add a rate')
  })

  it.each(['balancesLate', 'ratesLate'])('shows no number while %s', async (late) => {
    useStored.setState({ [late]: true })
    await open('/reports')
    await heading('December 2026')
    expect(walletsCard()).toBe('What I have')

    act(() => useStored.setState({ [late]: false }))
    expect(total()).toContain('200 in all wallets')
  })
})

const line = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Search' })
const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove / }).map(({ textContent }) => textContent)

const back = (router: Awaited<ReturnType<typeof open>>) => act(() => router.history.back())

describe('narrowed by filters', () => {
  const beef = {
    itemId: 'beef',
    itemName: 'Beef',
    parentItemId: 'meat',
    parentItemName: 'Meat',
    personId: 'wife',
  }
  const lamb = { ...beef, itemId: 'lamb', itemName: 'Lamb', personId: undefined }
  const bread = { itemId: 'bread', itemName: 'Bread', shopId: 'bazaar', shopName: 'Bazaar' }
  const food = [
    { ...row('2026-12-10', -5000, 'expense'), ...beef },
    { ...row('2026-12-11', -3000, 'expense'), ...lamb },
    { ...row('2026-12-12', -1000, 'expense'), ...bread, note: 'at the door' },
    { ...row('2026-11-10', -2000, 'expense'), ...beef },
    { ...row('2026-11-25', -4000, 'expense'), ...beef },
    { ...row('2026-02-10', -6000, 'expense'), ...beef },
  ]

  it('has every part of the filtered transactions, from the filters in the address', async () => {
    store(...food)
    await open('/reports?person=wife&chosen=expense')
    await heading('December 2026')
    expect(chips()).toEqual(['@Wife'])
    expect(lines()).toEqual({
      Income: ['0', 'usual 0', '0'],
      Expense: ['50', 'usual 20', '+30'],
      Difference: ['−50', 'usual −20', '−30'],
    })
    expect(verdict()).toContain('So far you spent 50 and earned 0')
    expect(screen.getByText(/^About/).textContent).toBe(
      'About 90 by the end of the month, usual 60',
    )
    expect(changeRows()).toEqual(['Food 50 usual 20 +30'])
    expect(paneRows('Items')).toEqual(['Meat 50'])
    expect(paneRows('Transactions')).toEqual(['10 Dec Beef −50.00 TMT'])
    expect(await screen.findByRole('button', { name: '2026-02: 6000' })).toBeTruthy()
  })

  it('takes a typed filter, beside the month and the category in the address', async () => {
    const user = userEvent.setup()
    store(...food)
    const router = await open('/', '/reports?month=2026-12&chosen=expense')
    await heading('December 2026')
    await user.type(line(), '@wife ')
    expect(chips()).toEqual(['@Wife'])
    expect(numbers().Expense).toBe('50')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        month: '2026-12',
        chosen: 'expense',
        person: ['wife'],
      }),
    )
    await user.keyboard(`${arm}[[`)
    await heading('November 2026')
    expect(numbers().Expense).toBe('60')
    back(router)
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('takes no dates, which the report period is there for', async () => {
    const user = userEvent.setup()
    await open('/reports?from=2026-12-10&to=2026-12-11')
    await heading('December 2026')
    expect(chips()).toEqual([])
    expect(numbers().Expense).toBe('3,421')
    expect(total()).toContain('200 in all wallets')
    await user.type(line(), 'from:2026-10{Enter}')
    expect(screen.getByText('“from:” is not a filter.')).toBeTruthy()
  })

  it('hides what I have, until the last chip is removed', async () => {
    const user = userEvent.setup()
    store(...food)
    const router = await open('/reports?item=bread')
    await heading('December 2026')
    expect(screen.queryByRole('region', { name: 'What I have' })).toBeNull()
    await user.click(screen.getByRole('button', { name: /^Remove / }))
    expect(total()).toContain('200 in all wallets')
    expect(numbers().Expense).toBe('3,511')
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  it('narrows to an item of the pane with Enter, and Back returns to the report before', async () => {
    const user = userEvent.setup()
    store(...food)
    const router = await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    act(() => inPane().getByRole('button', { name: 'Meat 80' }).focus())
    await user.keyboard('{Enter}')
    await waitFor(() => expect(chips()).toEqual(['item:Meat']))
    expect(numbers().Expense).toBe('80')
    expect(isOn('Meat 80')).toBe(true)
    expect(router.state.location.search).toEqual({ chosen: 'expense', item: ['meat'] })
    // It is narrowed to it already.
    await user.keyboard('{Enter}')
    back(router)
    await waitFor(() => expect(chips()).toEqual([]))
    expect(numbers().Expense).toBe('3,511')
    expect(paneTitle().textContent).toBe('Food')
  })

  it('narrows to a shop with a click, beside the other filters', async () => {
    const user = userEvent.setup()
    store(...food)
    const router = await open('/reports?chosen=expense&category=expense')
    await screen.findByRole('region', { name: 'Category' })
    await user.click(inPane().getByRole('button', { name: 'Bazaar 10' }))
    await waitFor(() => expect(chips()).toEqual(['/Food', 'shop:Bazaar']))
    expect(numbers().Expense).toBe('10')
    expect(router.history).toHaveLength(2)
  })

  it('is about the chosen item alone where several were filtered', async () => {
    const user = userEvent.setup()
    store(...food)
    await open('/reports?chosen=expense&item=beef&item=bread')
    await screen.findByRole('region', { name: 'Category' })
    // Beef without the lamb.
    await user.click(inPane().getByRole('button', { name: 'Meat 50' }))
    await waitFor(() => expect(chips()).toEqual(['item:Beef']))
    expect(paneRows('Items')).toEqual(['Meat 50'])
  })

  it('narrows to nothing on "None"', async () => {
    const user = userEvent.setup()
    store(...food)
    const router = await open('/reports?chosen=expense')
    await screen.findByRole('region', { name: 'Category' })
    const none = within(inPane().getByRole('list', { name: 'Shops' })).getByRole('button', {
      name: /^None/,
    })
    expect(none.getAttribute('aria-disabled')).toBe('true')
    await user.click(none)
    await user.keyboard('{Enter}')
    expect(router.state.location.search).toEqual({ chosen: 'expense' })
    expect(router.history).toHaveLength(1)
  })

  it('shows no number while typed text is read, and keeps the text and the keyboard', async () => {
    const user = userEvent.setup()
    store(...food)
    await open('/reports?chosen=expense')
    await screen.findByRole('button', { name: '2026-02: 6000' })
    act(() => useStored.setState({ late: true, olderLate: true }))
    await user.type(line(), 'do')
    expect(numbers()).toEqual(nothing)
    expect(verdict()).toBe('')
    expect(changeRows()).toEqual(['Food', 'Salary'])
    expect(screen.queryByRole('region', { name: 'What I have' })).toBeNull()

    // The bars are read by themselves, and those of before the text are no longer true.
    act(() => useStored.setState({ late: false }))
    expect(numbers().Expense).toBe('10')
    expect(screen.queryByRole('application')).toBeNull()
    act(() => useStored.setState({ olderLate: false }))
    expect(await screen.findByRole('button', { name: '2026-02: 0' })).toBeTruthy()

    await user.keyboard('or')
    expect(line().value).toBe('door')
    expect(line().matches(':focus')).toBe(true)
    expect(numbers().Expense).toBe('10')
  })

  it('goes from the line to the first row, once the rows are of the filters', async () => {
    const user = userEvent.setup()
    store(...food)
    await open('/reports')
    await heading('What changed')
    act(() => useStored.setState({ late: true }))
    await user.type(line(), 'door{Enter}')
    expect(chips()).toEqual(['“door”'])
    expect(line().matches(':focus')).toBe(false)
    expect(isAt(/^Food/)).toBe(false)
    act(() => useStored.setState({ late: false }))
    expect(isAt(/^Food 10/)).toBe(true)

    act(() => line().focus())
    await user.keyboard('{ArrowDown}')
    expect(isAt(/^Food 10/)).toBe(true)
  })

  it('shows zeros where nothing matches, and gives the keyboard to the empty list', async () => {
    const user = userEvent.setup()
    await open('/reports')
    await heading('What changed')
    await user.type(line(), 'nowhere{Enter}')
    expect(numbers()).toEqual({ Income: '0', Expense: '0', Difference: '0' })
    expect(changeRows()).toEqual([])
    expect(screen.getByRole('region', { name: 'Categories' }).matches(':focus')).toBe(true)
  })

  it('waits for no names where there is no filter', async () => {
    useStored.setState({ listsLate: true })
    await open('/reports')
    await heading('December 2026')
    expect(numbers().Expense).toBe('3,421')
  })

  it('shows nothing until the names of the filters are read', async () => {
    useStored.setState({ listsLate: true })
    store(...food)
    await open('/reports?item=gone')
    await heading('December 2026')
    expect(numbers()).toEqual(nothing)
    act(() => useStored.setState({ listsLate: false }))
    // An item that was deleted narrows nothing.
    expect(numbers().Expense).toBe('3,511')
  })
})

describe('corrections', () => {
  it('have a line of their own, which says they are not in the numbers', async () => {
    await open('/reports?month=2026-11')
    await heading('November 2026')
    expect(numbers().Expense).toBe('1,200')
    expect(screen.getByText(/^Corrections/).textContent).toBe(
      'Corrections −25, not in the numbers above.',
    )
  })

  it('have no line in a month without one', async () => {
    await open('/reports')
    await heading('December 2026')
    expect(screen.queryByText(/Corrections/)).toBeNull()
  })
})

describe('the address', () => {
  it.each([
    ['2026-11', 'November 2026'],
    ['2026-13', 'December 2026'],
    ['2026-1', 'December 2026'],
    ['11', 'December 2026'],
    ['', 'December 2026'],
    ['["2026-11"]', 'December 2026'],
    ['2026-11&span=month', 'November 2026'],
    ['2026-11&span=week&year=2025', 'November 2026'],
    ['2026-11&span=', 'November 2026'],
    ['2025-11&span=year&year=2026', '2026'],
    // The year of the month, where the address has none that can be read.
    ['2025-11&span=year', '2025'],
    ['2025-11&span=year&year=20', '2025'],
    ['2025-11&span=year&year=last', '2025'],
    ['2025-13&span=year', '2026'],
    ['2025-11&span=all', 'All time'],
  ])('with the month %j shows %s', async (month, title) => {
    await open(`/reports?month=${month}`)
    expect(await heading(title)).toBeTruthy()
  })
})

const span = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })

describe('a year', () => {
  const older = [
    row('2025-12-18', -200_000, 'expense'),
    row('2025-12-19', -50_000, 'expense'),
    row('2025-03-01', 100_000, 'income'),
    home('2025-05-05', -30_000, 'Rent'),
  ]

  it('is chosen with the arrow keys, shows the year of the month, and back shows that month', async () => {
    const user = userEvent.setup()
    store(...older)
    const router = await open('/', '/reports?month=2025-05&chosen=home')
    await heading('May 2025')
    act(() => screen.getByRole('region', { name: 'Reports' }).focus())
    await user.keyboard('{Tab}')
    expect(span('Month').matches(':focus')).toBe(true)

    await user.keyboard('{ArrowRight}')
    await heading('2025')
    expect(span('Year').matches(':checked:focus')).toBe(true)
    expect(router.state.location.search).toEqual({ month: '2025-05', span: 'year', chosen: 'home' })
    await user.keyboard(`${arm}]`)
    await heading('2026')
    expect(router.state.location.search).toMatchObject({ month: '2025-05', year: 2026 })

    act(() => span('Year').focus())
    await user.keyboard('{ArrowLeft}')
    await heading('May 2025')
    expect(router.state.location.search).toEqual({ month: '2025-05', chosen: 'home' })
    back(router)
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('is chosen with the mouse, and its buttons step to the year before and after', async () => {
    const user = userEvent.setup()
    await open('/reports')
    await heading('December 2026')
    await user.click(screen.getByText('Year'))
    await heading('2026')
    await user.click(screen.getByRole('button', { name: 'Previous year' }))
    await heading('2025')
    await user.click(screen.getByRole('button', { name: 'Next year' }))
    expect(await heading('2026')).toBeTruthy()
  })

  it('that is not over is set beside the year before up to the same day, and says so', async () => {
    store(...older)
    await open('/reports?span=year')
    await heading('2026')
    expect(answered.read).toEqual({ first: '2025-01-01', last: '2026-12-31', filters: [] })
    expect(screen.getAllByText('2025 up to 18 Dec')).toHaveLength(2)
    expect(lines()).toEqual({
      Income: ['5,300', '2025: 1,000', '+4,300'],
      Expense: ['4,621', '2025: 2,300', '+2,321'],
      Difference: ['+680', '2025: −1,300', '+1,980'],
    })
    expect(verdict()).toBe(
      'So far in 2026 you spent 4,621 and earned 5,300, which leaves +680. ' +
        'Spending was 2,321 more than in 2025 up to 18 Dec. ' +
        'Food took more than in 2025 up to 18 Dec; Home took less.',
    )
    expect(changeRows()).toEqual([
      'Food 4,621 2025: 2,000 +2,621',
      'Home 0 2025: 300 −300',
      'Salary 5,300 2025: 1,000 +4,300',
    ])
    expect(forecastCard()).toBeNull()
    expect(screen.getByText(/^Corrections/).textContent).toContain('−25')
  })

  it('that is over is set beside the whole year before', async () => {
    vi.setSystemTime(new Date(2027, 0, 9, 12))
    store(...older)
    await open('/reports?span=year&year=2026')
    await heading('2026')
    expect(lines().Expense).toEqual(['4,621', '2025: 2,800', '+1,821'])
    expect(screen.queryByText(/up to/)).toBeNull()
    expect(verdict()).toBe(
      'In 2026 you spent 4,621 and earned 5,300, which leaves +680. ' +
        'Spending was 1,821 more than in 2025. Food took more than in 2025; Home took less.',
    )
  })

  it('has no comparison with nothing in the year before', async () => {
    await open('/reports?span=year')
    await heading('2026')
    expect(lines()).toEqual({ Income: ['5,300'], Expense: ['4,621'], Difference: ['+680'] })
    expect(changeRows()).toEqual(['Food 4,621', 'Salary 5,300'])
    expect(verdict()).toBe('So far in 2026 you spent 4,621 and earned 5,300, which leaves +680.')
  })

  it('has its twelve months in the pane from the one read, and one of them opens as a month', async () => {
    const user = userEvent.setup()
    useStored.setState({ olderLate: true })
    const router = await open('/reports?span=year&year=2026&month=2026-12&chosen=expense')
    const november = await screen.findByRole('button', { name: '2026-11: 120000' })
    expect(within(screen.getByRole('application')).getAllByRole('button')).toHaveLength(12)
    expect(screen.queryByText(/^usual month/)).toBeNull()
    expect(paneRows('Transactions')).toHaveLength(3)

    await user.click(november)
    await heading('November 2026')
    expect(router.state.location.search).toEqual({ month: '2026-11', chosen: 'expense' })
    // The chart that was clicked in keeps the keyboard.
    expect(november.matches(':focus')).toBe(true)
    back(router)
    await heading('2026')
  })

  it('has what I have at the month ends of the year', async () => {
    useStored.setState({
      balances: [balance('2024-12', 5000), balance('2025-12', 9000), balance('2026-12', 20_000)],
    })
    await open('/reports?span=year&year=2025')
    await heading('2025')
    expect(total()).toBe('90 in all wallets at the end of Dec 2025, +40 since the end of Jan 2025')
    cleanup()
    vi.setSystemTime(new Date(2026, 0, 9, 12))
    await open('/reports?span=year&year=2026')
    await heading('2026')
    // The end of January is still to come.
    expect(total()).toBe('200 in all wallets')
  })

  it('stays when a filter is typed', async () => {
    const user = userEvent.setup()
    const router = await open('/reports?span=year&year=2026')
    await heading('2026')
    await user.type(line(), '@wife ')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ span: 'year', year: 2026, person: ['wife'] }),
    )
  })
})

describe('all time', () => {
  const older = [
    { ...row('2024-02-03', -30_000, 'expense'), personId: 'wife' },
    { ...home('2025-05-05', -90_000, 'Rent'), personId: 'wife' },
  ]

  it('has every transaction and no comparison', async () => {
    const user = userEvent.setup()
    store(...older)
    const router = await open('/reports?month=2026-11')
    await heading('November 2026')
    await user.click(screen.getByText('All time'))
    await heading('All time')
    expect(router.state.location.search).toEqual({ month: '2026-11', span: 'all' })
    expect(lines()).toEqual({ Income: ['5,300'], Expense: ['5,821'], Difference: ['−521'] })
    expect(verdict()).toBe('You spent 5,821 and earned 5,300, which leaves −521.')
    expect(changeRows()).toEqual(['Food 4,921', 'Home 900', 'Salary 5,300'])
    expect(screen.getByText(/^Corrections/).textContent).toContain('−25')
    expect(forecastCard()).toBeNull()

    await user.click(screen.getByText('Month'))
    await heading('November 2026')
  })

  it('has nothing to step to, with its keys or its buttons', async () => {
    const user = userEvent.setup()
    const router = await open('/reports?span=all')
    await heading('All time')
    await user.keyboard(`${arm}[[`)
    expect(router.state.location.search).toEqual({ span: 'all' })
    for (const name of ['Previous', 'Next']) {
      expect(screen.getByRole('button', { name }).matches(':disabled')).toBe(true)
    }
  })

  it('shows what a filter cost in total and by category, with its transactions in the pane', async () => {
    store(...older)
    await open('/reports?span=all&person=wife&chosen=Rent')
    await heading('All time')
    expect(numbers().Expense).toBe('1,200')
    expect(changeRows()).toEqual(['Home 900', 'Food 300'])
    expect(paneRows('Transactions')).toEqual(['5 May 2025 Rent −900.00 TMT'])
    expect(inPane().queryByRole('heading', { name: '12 months' })).toBeNull()
    expect(screen.queryByRole('application')).toBeNull()
  })

  it('has what I have since the first transaction', async () => {
    useStored.setState({ first: [{ date: '2024-02-03' }], balances: [balance('2024-02', 7000)] })
    await open('/reports?span=all')
    await heading('All time')
    expect(total()).toBe('70 in all wallets, 0 since the end of Feb 2024')
    act(() => useStored.setState({ firstLate: true }))
    expect(walletsCard()).toBe('What I have')
  })
})

describe('stepping a month', () => {
  it('goes back and forward with the prefix and [ or ], and keeps the month in the address', async () => {
    const user = userEvent.setup()
    const router = await open('/', '/reports')
    await heading('December 2026')

    await user.keyboard(`${arm}[[`)
    await heading('November 2026')
    expect(numbers().Expense).toBe('1,200')
    expect(router.state.location.searchStr).toBe('?month=2026-11')

    await user.keyboard(`${arm}]`)
    await heading('December 2026')
    await user.keyboard(`${arm}]`)
    await heading('January 2027')
  })

  it('steps from the current month where the address has none that can be read', async () => {
    const user = userEvent.setup()
    await open('/reports?month=2026-13')
    await heading('December 2026')
    await user.keyboard(`${arm}[[`)
    expect(await heading('November 2026')).toBeTruthy()
  })

  it('goes back and forward with its buttons, which keep the keyboard', async () => {
    const user = userEvent.setup()
    await open('/reports?month=2026-01')
    await heading('January 2026')
    const previous = screen.getByRole('button', { name: 'Previous month' })
    await user.click(previous)
    await heading('December 2025')
    expect(previous.matches(':focus')).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    await heading('January 2026')
  })

  it('takes the place of the history entry, so Back leaves the page', async () => {
    const user = userEvent.setup()
    const router = await open('/', '/reports')
    await heading('December 2026')
    await user.keyboard(`${arm}[[`)
    await user.keyboard(`${arm}[[`)
    await heading('October 2026')
    act(() => router.history.back())
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})

describe('a late answer', () => {
  it('shows nothing until the first transaction is known too', async () => {
    useStored.setState({ firstLate: true })
    await open('/reports')
    await heading('December 2026')
    expect(numbers()).toEqual(nothing)
    expect(verdict()).toBe('')

    act(() => useStored.setState({ firstLate: false }))
    expect(numbers().Income).toBe('5,300')
  })

  it('shows nothing at first, never zero', async () => {
    useStored.setState({ late: true })
    await open('/reports')
    await heading('December 2026')
    expect(numbers()).toEqual(nothing)

    act(() => useStored.setState({ late: false }))
    expect(numbers().Income).toBe('5,300')
  })

  it('shows nothing after a step, never the numbers of the month before', async () => {
    const user = userEvent.setup()
    await open('/reports?month=2026-11')
    await heading('November 2026')
    useStored.setState({ late: true })
    await user.keyboard(`${arm}]`)
    await heading('December 2026')
    expect(numbers()).toEqual(nothing)
    expect(verdict()).toBe('')
    expect(screen.queryByText(/Corrections/)).toBeNull()

    act(() => useStored.setState({ late: false }))
    expect(numbers().Expense).toBe('3,421')
  })
})
