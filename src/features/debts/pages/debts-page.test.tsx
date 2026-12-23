import { act, cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TransactionDraft } from '@/db/transactions'
import { walletsQuery } from '@/db/wallets'
import { allCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { calendarDate } from '@/shared/date/calendar-date'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useDebtsCommands } from '../commands'
import { useChosenPerson } from '../stores/chosen-person'
import { DebtsPage } from './debts-page'

// The live queries need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  balances: undefined as unknown[] | undefined,
  rates: [] as { currency: string; rate: number }[],
  people: [] as { id: string; name: string }[],
  history: new Map<string, unknown[]>(),
  wallets: [] as { id: string; name: string; currency: string; archived: number }[],
}))
const addTransaction = vi.hoisted(() => vi.fn<(draft: TransactionDraft) => Promise<unknown>>())
const deleteTransaction = vi.hoisted(() => vi.fn<(id: string) => Promise<unknown>>())
const debtBalancesQuery = vi.hoisted(() => ({}))
const peopleQuery = vi.hoisted(() => ({}))
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: object & { historyOf?: string }) => {
    if (query.historyOf !== undefined) {
      return stored.history.get(query.historyOf) ?? []
    }
    if (query === peopleQuery) {
      return stored.people
    }
    if (query === walletsQuery) {
      return stored.wallets
    }
    return query === debtBalancesQuery ? stored.balances : stored.rates
  },
}))
vi.mock('@/db/debts', () => ({
  debtBalancesQuery,
  debtTransactionsQuery: (historyOf: string) => ({ historyOf }),
}))
vi.mock('@/db/people', () => ({ peopleQuery }))
vi.mock('@/db/transactions', async (original) => ({
  ...(await original<object>()),
  addTransaction,
  deleteTransaction,
}))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, onClick, children }: { to: string; onClick?: () => void; children: ReactNode }) => (
    <a
      href={to}
      onClick={(event) => {
        event.preventDefault()
        onClick?.()
      }}
    >
      {children}
    </a>
  ),
  useRouterState: () => true,
}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const ali = { personId: 'ali', name: 'Ali', currency: 'TMT', debt: 30_000 }
const guests = [
  { personId: 'guests', name: 'Guests', currency: 'TMT', debt: 5000 },
  { personId: 'guests', name: 'Guests', currency: 'USD', debt: -2000 },
]
const merdan = { personId: 'merdan', name: 'Merdan', currency: 'USD', debt: -10_000 }

const openInPeople = vi.fn()
const page = () => <DebtsPage onOpenInPeople={openInPeople} />

beforeEach(() => {
  stored.balances = [merdan, ali, ...guests]
  stored.people = ['Ali', 'Guests', 'Merdan', 'Oraz'].map((name) => ({
    id: name.toLowerCase(),
    name,
  }))
  stored.history = new Map([
    [
      'ali',
      [
        { id: 't1', date: '2026-12-01', amount: -50_000, currency: 'TMT', note: 'for the car' },
        { id: 't2', date: '2026-12-15', amount: 20_000, currency: 'TMT', note: '' },
      ],
    ],
    [
      'oraz',
      [
        { id: 't3', date: '2026-12-02', amount: 1000, currency: 'USD', note: null },
        { id: 't4', date: '2026-12-03', amount: -1000, currency: 'USD', note: null },
      ],
    ],
  ])
  stored.wallets = [
    { id: 'old', name: 'Old', currency: 'TMT', archived: 1 },
    { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0 },
    { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0 },
    { id: 'card', name: 'Card', currency: 'TMT', archived: 0 },
  ]
  openInPeople.mockReset()
  addTransaction.mockReset().mockResolvedValue({ id: 'repayment' })
  deleteTransaction.mockReset().mockResolvedValue({})
  useUndoStore.setState({ message: undefined })
  stored.rates = [{ currency: 'USD', rate: 19.5 }]
  useChosenPerson.setState({ chosen: undefined })
})
afterEach(cleanup)

const rows = () => screen.queryAllByRole('button').filter((row) => row.hasAttribute('aria-pressed'))
const pane = () => screen.getByRole('region', { name: 'Person' })
const total = (name: string) => screen.getByText(name).nextElementSibling?.textContent
const hasFocus = (element: HTMLElement) => element.matches(':focus')

describe('the list', () => {
  it('shows nothing until the database has answered', () => {
    stored.balances = undefined
    const { container } = render(page())
    expect(container.textContent).toBe('')
  })

  it('lists each person by name with every balance in words', () => {
    render(page())
    expect(rows().map((row) => row.textContent)).toEqual([
      'Aliowes you 300.00 TMT',
      'Guestsowes you 50.00 TMTyou owe 20.00 USD',
      'Merdanyou owe 100.00 USD',
    ])
  })

  it('says how a debt starts', () => {
    render(page())
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })

  it('says so when there is no balance', () => {
    stored.balances = []
    render(page())
    expect(screen.getByText('Nobody owes you and you owe nobody.')).toBeTruthy()
    expect(rows()).toEqual([])
    expect(screen.getByText('/debt @ali -500')).toBeTruthy()
  })
})

describe('the totals', () => {
  it('adds each direction in the main currency', () => {
    render(page())
    expect(total('Owed to you')).toBe('350.00 TMT')
    expect(total('Owed by you')).toBe('2,340.00 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('names a currency with no rate today', () => {
    stored.rates = []
    render(page())
    expect(total('Owed by you')).toBe('0.00 TMT')
    expect(screen.getByText('USD not included, no rate.')).toBeTruthy()
  })
})

describe('the chosen person', () => {
  it('is nobody at first', () => {
    render(page())
    expect(pane().textContent).toBe('Choose a person.')
  })

  it('shows the name and each balance in words', async () => {
    const user = userEvent.setup()
    render(page())
    await user.click(screen.getByRole('button', { name: /^Guests/ }))
    expect(screen.getByRole('heading', { name: 'Guests' })).toBeTruthy()
    expect(pane().textContent).toContain('Guests owes you 50.00 TMT')
    expect(pane().textContent).toContain('You owe Guests 20.00 USD')
  })

  it('follows the balances as they change', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(page())
    stored.balances = [{ ...ali, debt: -100 }]
    rerender(page())
    expect(pane().textContent).toContain('You owe Ali 1.00 TMT')
  })

  it('has the history as a table, newest first, with the balance after each', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    const table = within(screen.getByRole('table', { name: 'Debt transactions' }))
    expect(table.getAllByRole('row').map((row) => row.textContent)).toEqual([
      'DateWhatAmountNoteBalance after',
      '15 Dec 2026got back 200.00 TMT+200.00 TMTowes you 300.00 TMT',
      '1 Dec 2026lent 500.00 TMT−500.00 TMTfor the carowes you 500.00 TMT',
    ])
    expect(table.queryByRole('link')).toBeNull()
    expect(table.queryByRole('button')).toBeNull()
  })

  it('opens in People', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    const link = screen.getByRole('link', { name: 'Open in People' })
    expect(link.getAttribute('href')).toBe('/lists/people')
    await user.click(link)
    expect(openInPeople).toHaveBeenCalledWith('ali')
  })

  it('opens with the whole history at a balance of zero, though the list leaves them out', () => {
    useChosenPerson.setState({ chosen: 'oraz' })
    render(page())
    expect(rows().some((row) => row.textContent.includes('Oraz'))).toBe(false)
    expect(screen.getByRole('heading', { name: 'Oraz' })).toBeTruthy()
    expect(pane().textContent).toContain('Nothing owed')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('is nobody once the person is gone, as after a merge', () => {
    useChosenPerson.setState({ chosen: 'gone' })
    render(page())
    expect(pane().textContent).toBe('Choose a person.')
  })

  it('goes back to the list on the phone', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(screen.getByRole('button', { name: 'Debts' }))
    expect(pane().textContent).toBe('Choose a person.')
  })
})

function WithPaneKeys({ children = page() }: { children?: ReactNode }) {
  usePaneCommands()
  useDebtsCommands()
  useShortcutListener('/debts')
  return children
}

describe('the keyboard', () => {
  it('starts on the list and moves through it with the arrows', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    expect(hasFocus(rows()[0]!)).toBe(true)

    await user.keyboard('{ArrowDown}')
    expect(useChosenPerson.getState().chosen).toBe('guests')
    expect(hasFocus(rows()[1]!)).toBe(true)

    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(useChosenPerson.getState().chosen).toBe('merdan')
    await user.keyboard('{ArrowUp}')
    expect(useChosenPerson.getState().chosen).toBe('guests')
    expect(rows().map((row) => row.tabIndex)).toEqual([-1, 0, -1])
  })

  it('goes into the pane of the person with Enter, and back with the prefix', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    await user.keyboard('{Enter}')
    expect(useChosenPerson.getState().chosen).toBe('ali')
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)

    await user.keyboard('{Control>}b{/Control}1')
    expect(hasFocus(rows()[0]!)).toBe(true)
    await user.keyboard('{Enter}')
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)
  })

  it('starts in the pane of a person whom the list leaves out', () => {
    useChosenPerson.setState({ chosen: 'oraz' })
    render(<WithPaneKeys />)
    expect(hasFocus(screen.getByRole('heading', { name: 'Oraz' }))).toBe(true)
  })

  it('stays on the chosen person when the balance reaches zero', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(page())
    act(() => screen.getByRole('heading', { name: 'Ali' }).focus())
    stored.balances = guests
    rerender(page())
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)
    expect(pane().textContent).toContain('Nothing owed')
  })
})

const pressSettleKey = (user: ReturnType<typeof userEvent.setup>) =>
  user.keyboard('{Control>}b{/Control}p')
const settleCommand = () =>
  allCommands(useCommandStore.getState().groups).find(({ id }) => id === 'settle-debt')
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name)
const settleButtons = () => screen.queryAllByRole('button', { name: 'Settle' })
const settleForm = () => screen.queryByRole('form')
const message = () => useUndoStore.getState().message
const repayment = {
  date: calendarDate(new Date()),
  categoryId: 'debt',
  itemId: null,
  eventId: null,
  shopId: null,
  tagIds: [],
  note: '',
  toFinish: false,
}

const openSettle = async (person: string) => {
  const user = userEvent.setup()
  useChosenPerson.setState({ chosen: person })
  render(<WithPaneKeys />)
  await pressSettleKey(user)
  return user
}

describe('settling a debt', () => {
  it('proposes a repayment of exactly what is left, which Enter records', async () => {
    const user = await openSettle('ali')
    expect(field('Amount, TMT').value).toBe('300.00')
    expect(field('Date').value).toBe(calendarDate(new Date()))
    expect(field('Note').value).toBe('')

    await user.keyboard('{Enter}')
    expect(addTransaction.mock.calls).toEqual([
      [{ ...repayment, walletId: 'cash', amount: 30_000, direction: 'in', personIds: ['ali'] }],
    ])
    expect(settleForm()).toBeNull()
    expect(message()?.text).toBe('Got back 300.00 TMT from Ali.')

    await message()?.action?.()
    expect(deleteTransaction.mock.calls).toEqual([['repayment']])
  })

  it('stays on the person, who has the new line and owes nothing, and keeps the keyboard', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(<WithPaneKeys>{page()}</WithPaneKeys>)
    await pressSettleKey(user)
    await user.keyboard('{Enter}')
    stored.balances = guests
    stored.history.set('ali', [
      ...stored.history.get('ali')!,
      { id: 'repayment', date: '2026-12-23', amount: 30_000, currency: 'TMT', note: '' },
    ])
    rerender(<WithPaneKeys>{page()}</WithPaneKeys>)

    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)
    expect(pane().textContent).toContain('Nothing owed')
    expect(settleButtons()).toEqual([])
    expect(within(screen.getByRole('table')).getAllByRole('row')[1]?.textContent).toBe(
      '23 Dec 2026got back 300.00 TMT+300.00 TMTnothing owed',
    )
  })

  it('says nothing is owed in one currency while another is open', () => {
    stored.balances = [guests[1]]
    stored.history.set('guests', [
      { id: 'g1', date: '2026-12-01', amount: -5000, currency: 'TMT', note: '' },
      { id: 'g2', date: '2026-12-02', amount: 2000, currency: 'USD', note: '' },
      { id: 'g3', date: '2026-12-03', amount: 5000, currency: 'TMT', note: '' },
    ])
    useChosenPerson.setState({ chosen: 'guests' })
    render(page())
    const lines = within(screen.getByRole('list', { name: 'Balances' })).getAllByRole('listitem')
    expect(lines.map((line) => line.textContent.trim())).toEqual([
      'You owe Guests 20.00 USD Settle',
      'Nothing owed in TMT',
    ])
  })

  it('goes into a wallet when the person owes, any active one of the currency', async () => {
    const user = await openSettle('guests')
    const wallet = screen.getByLabelText<HTMLSelectElement>('Into wallet')
    expect([...wallet.options].map((option) => option.text)).toEqual(['Cash', 'Card'])
    await user.selectOptions(wallet, 'Card')
    await user.clear(field('Date'))
    await user.type(field('Date'), '2026-12-20')
    await user.type(field('Note'), 'in cash{Enter}')
    expect(addTransaction.mock.calls).toEqual([
      [
        {
          ...repayment,
          walletId: 'card',
          amount: 5000,
          date: '2026-12-20',
          note: 'in cash',
          direction: 'in',
          personIds: ['guests'],
        },
      ],
    ])
  })

  it('goes from a wallet when the user owes, by the button of that balance', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'guests' })
    render(page())
    await user.click(settleButtons()[1]!)
    const wallet = screen.getByLabelText<HTMLSelectElement>('From wallet')
    expect(wallet.value).toBe('dollars')
    expect(hasFocus(field('Amount, USD'))).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Record' }))
    expect(addTransaction.mock.calls[0]?.[0]).toMatchObject({
      walletId: 'dollars',
      amount: 2000,
      direction: 'out',
    })
    expect(message()?.text).toBe('Paid back 20.00 USD to Guests.')
  })

  it('has one form open at a time', async () => {
    const user = await openSettle('guests')
    await user.click(settleButtons()[1]!)
    expect(screen.getByRole('form', { name: 'You pay Guests back' })).toBeTruthy()
    expect(screen.getAllByRole('form')).toHaveLength(1)
  })

  it('takes a part of what is left', async () => {
    const user = await openSettle('ali')
    // The proposed amount is selected, so typing replaces it.
    await user.keyboard('120.5{Enter}')
    expect(addTransaction.mock.calls[0]?.[0]).toMatchObject({ amount: 12_050, direction: 'in' })
    expect(message()?.text).toBe('Got back 120.50 TMT from Ali.')
  })

  it.each([
    ['0', 'Type an amount above zero.'],
    ['', 'Type an amount above zero.'],
    ['-5', 'Type an amount above zero.'],
    ['12abc', 'Type a number, such as 1840.50.'],
    ['1.234', 'Use at most 2 decimals.'],
  ])('keeps an amount of "%s" in the field with the reason', async (text, reason) => {
    const user = await openSettle('ali')
    await user.keyboard('{Backspace}' + text + '{Enter}')
    expect(field('Amount, TMT').value).toBe(text)
    expect(field('Amount, TMT').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText(reason)).toBeTruthy()
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('keeps what was typed when it is refused, with the reason', async () => {
    addTransaction.mockRejectedValueOnce(new IntegrityError('No USD rate on 23 Dec'))
    const user = await openSettle('merdan')
    await user.keyboard('40{Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('No USD rate on 23 Dec')
    expect(field('Amount, USD').value).toBe('40')
    expect(message()).toBeUndefined()
  })

  it('closes on Esc, with the keyboard back on Settle, and records nothing', async () => {
    const user = await openSettle('ali')
    await user.keyboard('5{Escape}')
    expect(settleForm()).toBeNull()
    expect(hasFocus(settleButtons()[0]!)).toBe(true)
    expect(addTransaction).not.toHaveBeenCalled()

    await pressSettleKey(user)
    expect(field('Amount, TMT').value).toBe('300.00')
  })

  it('is closed for a person who is chosen again', async () => {
    await openSettle('ali')
    act(() => useChosenPerson.setState({ chosen: 'guests' }))
    expect(settleForm()).toBeNull()
    act(() => useChosenPerson.setState({ chosen: 'ali' }))
    expect(settleForm()).toBeNull()
  })

  it('says how to type the repayment when no active wallet has the currency', async () => {
    stored.wallets = stored.wallets.filter(({ id }) => id !== 'dollars')
    await openSettle('merdan')
    expect(settleForm()).toBeNull()
    expect(message()).toEqual({
      text: 'No active wallet in USD. Type the repayment in the quick line with orig:100.00usd.',
      action: undefined,
    })
  })

  it('is listed with its key, and usable only with a balance that is not zero', () => {
    render(<WithPaneKeys />)
    expect(settleCommand()).toMatchObject({
      title: 'Settle debt',
      shortcut: 'prefix p',
      shortcutPage: '/debts',
      usable: false,
    })
    act(() => useChosenPerson.setState({ chosen: 'oraz' }))
    expect(settleCommand()?.usable).toBe(false)
    act(() => useChosenPerson.setState({ chosen: 'ali' }))
    expect(settleCommand()?.usable).toBe(true)
  })
})
