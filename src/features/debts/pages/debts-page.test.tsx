import { act, cleanup, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { categoriesQuery } from '@/db/categories'
import type { TransactionDraft } from '@/db/transactions'
import { walletsQuery } from '@/db/wallets'
import { allCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { today } from '@/shared/date/calendar-date'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { runAction, useUndoStore } from '@/shared/undo/undo-store'
import { useDebtsCommands } from '../commands'
import { useChosenPerson } from '../stores/chosen-person'
import { useOpenForm } from '../stores/open-form'
import { DebtsPage } from './debts-page'
import { offered, pick, shownIn } from '@/shared/ui/test-pick'
import type { Named } from '@/shared/names/named'

// The live queries need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  balances: undefined as unknown[] | undefined,
  rates: [] as { currency: string; rate: number; startDate: string }[],
  people: [] as Named[],
  history: new Map<string, unknown[]>(),
  /** Undefined while they are not read. */
  wallets: [] as
    { id: string; name: string; currency: string; archived: number; balance: number }[] | undefined,
  categories: [] as unknown[],
}))
const addTransaction = vi.hoisted(() => vi.fn<(draft: TransactionDraft) => Promise<unknown>>())
const undoAdd = vi.hoisted(() => vi.fn<(added: unknown) => Promise<void>>())
const forgive = vi.hoisted(() => vi.fn<(draft: unknown) => Promise<unknown>>())
const undoForgive = vi.hoisted(() => vi.fn<(forgiven: unknown) => Promise<void>>())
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
    if (query === categoriesQuery) {
      return stored.categories
    }
    return query === debtBalancesQuery ? stored.balances : stored.rates
  },
}))
vi.mock('@/db/debts', () => ({
  debtBalancesQuery,
  debtTransactionsQuery: (historyOf: string) => ({ historyOf }),
  forgive,
  undoForgive,
}))
vi.mock('@/db/people', () => ({ peopleQuery }))
vi.mock('@/db/transactions', async (original) => ({
  ...(await original<object>()),
  addTransaction,
  undoAdd,
}))
interface LinkProps {
  to: string
  search: Record<string, string>
  children: ReactNode
}
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ to, search, children }: LinkProps) => (
    <a href={`${to}?${new URLSearchParams(search).toString()}`}>{children}</a>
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

const category = (id: string, name: string, extra = {}) => ({
  id,
  name,
  kind: 'expense',
  parentId: null,
  icon: 'tag',
  color: 'green',
  archived: 0,
  ...extra,
})
const page = () => <DebtsPage />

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
    { id: 'old', name: 'Old', currency: 'TMT', archived: 1, balance: 0 },
    { id: 'cash', name: 'Cash', currency: 'TMT', archived: 0, balance: 124_000 },
    { id: 'dollars', name: 'Dollars', currency: 'USD', archived: 0, balance: 30_000 },
    { id: 'card', name: 'Card', currency: 'TMT', archived: 0, balance: -3500 },
  ]
  stored.categories = [
    category('family', 'Family'),
    category('gifts', 'Gifts', { parentId: 'family', color: null }),
    category('gone', 'Gone', { archived: 1 }),
    category('commission', 'Commission'),
    category('debt', 'Debt', { kind: null }),
    category('correction', 'Correction', { kind: null }),
    category('presents', 'Presents', { kind: 'income' }),
  ]
  forgive.mockReset().mockResolvedValue({ debt: { amount: 30_000 }, counted: { amount: -30_000 } })
  undoForgive.mockReset().mockResolvedValue()
  addTransaction.mockReset().mockResolvedValue({ id: 'repayment' })
  undoAdd.mockReset().mockResolvedValue()
  useUndoStore.setState({ message: undefined })
  stored.rates = [{ currency: 'USD', rate: 19.5, startDate: '2026-01-01' }]
  useChosenPerson.setState({ chosen: undefined })
})
afterEach(cleanup)

const rows = () => screen.queryAllByRole('button').filter((row) => row.hasAttribute('aria-pressed'))
const pane = () => screen.getByRole('region', { name: 'Person' })
const total = (name: string) => screen.getByText(name).nextElementSibling?.textContent
// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element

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
      '15 Dec 2026got back 200.00 TMT+200.00 TMTBalance after owes you 300.00 TMT',
      '1 Dec 2026lent 500.00 TMT−500.00 TMTfor the carBalance after owes you 500.00 TMT',
    ])
    expect(table.queryByRole('link')).toBeNull()
    expect(table.queryByRole('button')).toBeNull()
  })

  it('opens in People', () => {
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    const link = screen.getByRole('link', { name: 'Open in People' })
    expect(link.getAttribute('href')).toBe('/lists/people?person=ali')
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

/** The last letter of a control of the pane, where its key stands while armed. */
const lastLetter = (role: 'button' | 'link', name: string) =>
  within(pane()).getAllByRole(role, { name })[0]!.textContent.at(-1)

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

  it('shows the keys of the chosen person in the list and in the pane', async () => {
    useChosenPerson.setState({ chosen: 'ali' })
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    for (const number of ['1', '2']) {
      await user.keyboard(`{Control>}b{/Control}${number}`)
      await user.keyboard('{Control>}b{/Control}')
      expect([
        lastLetter('button', 'Settle'),
        lastLetter('button', 'Forgive the rest'),
        lastLetter('link', 'Open in People'),
      ]).toEqual(['P', 'F', 'J'])
      await user.keyboard('{Escape}')
    }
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
  date: today(),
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
    expect(field('Date').value).toBe(today())
    expect(field('Note').value).toBe('')

    await user.keyboard('{Enter}')
    expect(addTransaction.mock.calls).toEqual([
      [{ ...repayment, walletId: 'cash', amount: 30_000, direction: 'in', personIds: ['ali'] }],
    ])
    expect(settleForm()).toBeNull()
    expect(message()?.text).toBe('Got back 300.00 TMT from Ali.')

    await message()?.action?.()
    expect(undoAdd.mock.calls).toEqual([[{ id: 'repayment' }]])
  })

  it('says why the undo of a repayment that was changed since is refused', async () => {
    undoAdd.mockRejectedValueOnce(new IntegrityError('The transaction has changed since.'))
    const user = await openSettle('ali')
    await user.keyboard('{Enter}')
    await message()?.action?.()
    expect(message()?.text).toBe('Not undone. The transaction has changed since.')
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
      '23 Dec 2026got back 300.00 TMT+300.00 TMTBalance after nothing owed',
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
    expect(lines.map((line) => line.textContent.replaceAll(/\s+/g, ' ').trim())).toEqual([
      'You owe Guests 20.00 USD Settle Forgive the rest',
      'Nothing owed in TMT',
    ])
  })

  it('goes into a wallet when the person owes, any active one of the currency', async () => {
    const user = await openSettle('guests')
    const wallet = screen.getByLabelText('Into wallet')
    expect(await offered(user, wallet)).toEqual(['Cash 1,240.00 TMT', 'Card −35.00 TMT'])
    await pick(user, wallet, /^Card/)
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

  it.each(['18.12.2026', '2026-12-32', '18'])('refuses %j as the date', async (text) => {
    const user = await openSettle('ali')
    await user.clear(field('Date'))
    await user.type(field('Date'), text)
    await user.keyboard('{Enter}')
    expect(await screen.findByText('not a date, such as 2026-12-18')).toBeTruthy()
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('takes the date from the calendar, where Esc does not cancel the form', async () => {
    const user = await openSettle('ali')
    await user.clear(field('Date'))
    await user.type(field('Date'), '18{Enter}')
    await user.clear(field('Date'))
    await user.type(field('Date'), '2026-12-18{ArrowDown}')
    await screen.findByRole('dialog', { name: 'Calendar' })
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Calendar' })).toBeNull()
    expect(settleForm()).toBeTruthy()

    await user.keyboard('{ArrowDown}')
    await user.click(await screen.findByRole('button', { name: /20 Dec 2026/ }))
    expect(field('Date').value).toBe('2026-12-20')
    await user.keyboard('{Enter}')
    expect(addTransaction.mock.calls[0]![0].date).toBe('2026-12-20')
  })

  it('goes from a wallet when the user owes, by the button of that balance', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'guests' })
    render(page())
    await user.click(settleButtons()[1]!)
    expect(shownIn(screen.getByLabelText('From wallet'))).toBe('Dollars')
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

  it('says both parts of a repayment that crosses zero, as the history does', async () => {
    const user = await openSettle('ali')
    await user.keyboard('340{Enter}')
    expect(message()?.text).toBe('Got back 300.00 TMT, borrowed 40.00 TMT from Ali.')

    await user.click(screen.getByRole('button', { name: /Guests/ }))
    await user.click(settleButtons()[1]!)
    await user.keyboard('25{Enter}')
    expect(message()?.text).toBe('Paid back 20.00 USD, lent 5.00 USD to Guests.')
  })

  it.each([
    ['0', 'Type an amount above zero.'],
    ['', 'Type an amount above zero.'],
    ['-5', 'Type an amount above zero.'],
    ['12abc', 'not a number, such as 1840.50'],
    ['1.234', 'at most 2 decimals'],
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

  it('takes the keyboard back when asked again, with the amount selected and the typing kept', async () => {
    const user = await openSettle('ali')
    await user.keyboard('120')
    await user.type(field('Note'), 'in cash')
    await pressSettleKey(user)
    const amount = field('Amount, TMT')
    expect(hasFocus(amount)).toBe(true)
    expect([amount.selectionStart, amount.selectionEnd]).toEqual([0, 3])
    expect(field('Note').value).toBe('in cash')
  })

  it('is closed for a person who is chosen again', async () => {
    await openSettle('ali')
    act(() => useChosenPerson.setState({ chosen: 'guests' }))
    expect(settleForm()).toBeNull()
    act(() => useChosenPerson.setState({ chosen: 'ali' }))
    expect(settleForm()).toBeNull()
  })

  it('says how to type the repayment when no active wallet has the currency', async () => {
    stored.wallets = stored.wallets!.filter(({ id }) => id !== 'dollars')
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

const forgiveButtons = () => screen.getAllByRole('button', { name: 'Forgive the rest' })
const forgiveForm = () => screen.queryByRole('form', { name: /^Forgive the rest/ })
const forgiveField = (name: string) => within(forgiveForm()!).getByLabelText<HTMLInputElement>(name)
const forgiveKey = '{Control>}b{/Control}f'

describe('forgiving the rest', () => {
  it('opens under the balance it closes, with the keyboard in the category', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'guests' })
    render(page())
    expect(forgiveForm()).toBeNull()

    await user.click(forgiveButtons()[1]!)
    expect(within(screen.getAllByRole('listitem').at(-1)!).getByRole('form')).toBe(forgiveForm())
    expect(forgiveForm()!.textContent).toContain('Forgive the rest: 20.00 USD')
    expect(hasFocus(forgiveField('Category'))).toBe(true)

    await user.click(forgiveButtons()[0]!)
    expect(screen.getAllByRole('form')).toHaveLength(1)
    expect(forgiveForm()!.textContent).toContain('Forgive the rest: 50.00 TMT')
    expect(hasFocus(forgiveField('Category'))).toBe(true)
  })

  it('offers expense categories and the active wallets of the currency when the person owes', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    expect(shownIn(forgiveField('Category'))).toBe('Choose an expense category')
    expect(await offered(user, forgiveField('Category'))).toEqual([
      'Commission',
      'Family',
      'Family / Gifts',
    ])
    expect(await offered(user, forgiveField('Wallet'))).toEqual([
      'Cash 1,240.00 TMT',
      'Card −35.00 TMT',
    ])
    expect(shownIn(forgiveField('Wallet'))).toBe('Cash')
    expect(forgiveField('Note').value).toBe('Forgiven')
  })

  it('offers income categories when the user owes', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'merdan' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    expect(shownIn(forgiveField('Category'))).toBe('Choose an income category')
    expect(await offered(user, forgiveField('Category'))).toEqual(['Presents'])
    expect(await offered(user, forgiveField('Wallet'))).toEqual(['Dollars 300.00 USD'])
  })

  it('saves with Enter, dated today, and one undo removes both', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(<WithPaneKeys />)
    await user.keyboard(forgiveKey)
    await pick(user, forgiveField('Category'), 'Family / Gifts')
    await user.keyboard('{Enter}')

    expect(forgive.mock.calls).toEqual([
      [
        {
          personId: 'ali',
          currency: 'TMT',
          walletId: 'cash',
          categoryId: 'gifts',
          date: today(),
          note: 'Forgiven',
        },
      ],
    ])
    expect(forgiveForm()).toBeNull()
    expect(hasFocus(screen.getByRole('heading', { name: 'Ali' }))).toBe(true)

    expect(message()?.text).toBe('Forgave Ali 300.00 TMT. Counted as an expense.')
    await act(() => runAction(message()!.action!))
    expect(undoForgive).toHaveBeenCalledWith({
      debt: { amount: 30_000 },
      counted: { amount: -30_000 },
    })
  })

  it('says that the person forgave the user', async () => {
    forgive.mockResolvedValue({ debt: { amount: -10_000 }, counted: { amount: 10_000 } })
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'merdan' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await pick(user, forgiveField('Category'), 'Presents')
    await user.clear(forgiveField('Note'))
    await user.type(forgiveField('Note'), ' thanks {Enter}')
    expect(forgive.mock.calls[0]![0]).toMatchObject({ note: 'thanks', walletId: 'dollars' })
    expect(message()?.text).toBe('Merdan forgave you 100.00 USD. Counted as income.')
  })

  it('asks for the category at its field and saves nothing without one', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await user.keyboard('{Enter}')
    const category = forgiveField('Category')
    const reason = screen.getByRole('alert')
    expect(reason.textContent).toBe('Choose a category.')
    // Under the field, and so not above the buttons.
    expect(category.getAttribute('aria-describedby')).toBe(reason.id)
    expect(category.getAttribute('aria-invalid')).toBe('true')
    expect(forgive).not.toHaveBeenCalled()

    await pick(user, category, 'Family / Gifts')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(category.getAttribute('aria-invalid')).toBeNull()
  })

  it.each([
    ['choosing a category', (user: UserEvent) => pick(user, forgiveField('Category'), 'Family')],
    ['choosing a wallet', (user: UserEvent) => pick(user, forgiveField('Wallet'), /^Card/)],
    ['typing in Note', (user: UserEvent) => user.type(forgiveField('Note'), 's')],
  ])('clears the reason above the buttons on %s', async (_, change) => {
    forgive.mockRejectedValueOnce(new IntegrityError('No USD rate on 23 Dec'))
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await pick(user, forgiveField('Category'), 'Family / Gifts')
    await user.click(screen.getByRole('button', { name: 'Forgive' }))
    expect(screen.getByRole('alert').textContent).toBe('No USD rate on 23 Dec')

    await change(user)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the form and gives the reason when it is refused', async () => {
    forgive.mockRejectedValueOnce(new IntegrityError('No USD rate on 23 Dec'))
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await pick(user, forgiveField('Category'), 'Family / Gifts')
    await user.click(screen.getByRole('button', { name: 'Forgive' }))
    expect(screen.getByRole('alert').textContent).toBe('No USD rate on 23 Dec')
    expect(shownIn(forgiveField('Category'))).toBe('Family / Gifts')
  })

  it('cancels with Esc and gives the keyboard back to its button', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await user.keyboard('{Escape}')
    expect(forgiveForm()).toBeNull()
    expect(hasFocus(forgiveButtons()[0]!)).toBe(true)
    expect(forgive).not.toHaveBeenCalled()
  })

  it('only closes the open list with Esc, and cancels with the next one', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await user.keyboard('{ArrowDown}')
    await screen.findByRole('listbox')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(hasFocus(forgiveField('Category'))).toBe(true)
    await user.keyboard('{Escape}')
    expect(forgiveForm()).toBeNull()
  })

  it('opens by its key on the first balance', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'guests' })
    render(<WithPaneKeys />)
    await user.keyboard(forgiveKey)
    expect(forgiveForm()!.textContent).toContain('Forgive the rest: 50.00 TMT')
    expect(hasFocus(forgiveField('Category'))).toBe(true)
  })

  it('takes the keyboard back when asked again, with the typing kept', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(<WithPaneKeys />)
    await user.click(forgiveButtons()[0]!)
    await user.type(forgiveField('Note'), ' today')
    await user.keyboard(forgiveKey)
    expect(hasFocus(forgiveField('Category'))).toBe(true)
    expect(forgiveField('Note').value).toBe('Forgiven today')
  })

  it('does not open without an active wallet of the currency, and says why', async () => {
    stored.wallets = stored.wallets!.filter(({ id }) => id === 'old' || id === 'dollars')
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(<WithPaneKeys />)
    const reason = 'No active wallet in TMT. Forgiving this debt needs one.'

    await user.click(forgiveButtons()[0]!)
    expect(forgiveForm()).toBeNull()
    expect(message()?.text).toBe(reason)

    useUndoStore.setState({ message: undefined })
    await user.keyboard(forgiveKey)
    expect(forgiveForm()).toBeNull()
    expect(message()?.text).toBe(reason)
  })

  it('is closed again after another person was chosen', async () => {
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(forgiveButtons()[0]!)
    await user.click(screen.getByRole('button', { name: /^Merdan/ }))
    await user.click(screen.getByRole('button', { name: /^Ali/ }))
    expect(forgiveForm()).toBeNull()
  })

  it('takes the place of the Settle form, so that one form is open', async () => {
    const user = await openSettle('ali')
    await user.keyboard(forgiveKey)
    expect(screen.getAllByRole('form')).toEqual([forgiveForm()])
    await pressSettleKey(user)
    expect(forgiveForm()).toBeNull()
    expect(settleForm()).toBeTruthy()
  })

  it('has no button at a balance of zero', () => {
    useChosenPerson.setState({ chosen: 'oraz' })
    render(page())
    expect(screen.queryByRole('button', { name: 'Forgive the rest' })).toBeNull()
  })
})

it.each(['Settle', 'Forgive the rest'])(
  'does not say there is no wallet when %s is pressed before the wallets are read',
  async (name) => {
    stored.wallets = undefined
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    await user.click(screen.getByRole('button', { name }))

    expect(message()).toBeUndefined()
    expect(settleForm()).toBeNull()
  },
)

it.each(['settle', 'forgive'] as const)(
  'saves the %s form in the first wallet when the wallets load after it was asked for',
  async (form) => {
    const { wallets } = stored
    stored.wallets = []
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    const { rerender } = render(page())
    act(() =>
      useOpenForm.setState({ open: { form, personId: 'ali', currency: 'TMT' }, requests: 1 }),
    )
    stored.wallets = wallets
    // The compiler skips the pane unless its person is a new object.
    stored.balances = [ali]
    rerender(page())
    if (form === 'forgive') {
      await pick(user, forgiveField('Category'), 'Family / Gifts')
    }
    await user.click(
      screen.getByRole('button', { name: form === 'forgive' ? 'Forgive' : 'Record' }),
    )
    const save = form === 'forgive' ? forgive : addTransaction
    expect(save.mock.calls[0]![0]).toMatchObject({ walletId: 'cash' })
  },
)

it.each([
  ['settle', 'Record', addTransaction, 'The repayment could not be recorded. Try again.'],
  ['forgive', 'Forgive', forgive, 'The debt could not be forgiven. Try again.'],
] as const)(
  'dims the button of the %s form while it saves, then says that it failed with no reason',
  async (form, label, save, failure) => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    const saving = Promise.withResolvers<never>()
    save.mockReturnValueOnce(saving.promise)
    const user = userEvent.setup()
    useChosenPerson.setState({ chosen: 'ali' })
    render(page())
    act(() =>
      useOpenForm.setState({ open: { form, personId: 'ali', currency: 'TMT' }, requests: 1 }),
    )
    if (form === 'forgive') {
      await pick(user, forgiveField('Category'), 'Family / Gifts')
    }
    const button = screen.getByRole<HTMLButtonElement>('button', { name: label })

    await user.click(button)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(button.disabled).toBe(false)
    await user.click(button)
    expect(save).toHaveBeenCalledTimes(1)

    saving.reject(new Error('disk full'))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(failure)
    expect(button.getAttribute('aria-disabled')).toBeNull()
  },
)

it('records one repayment when the balance changes while the save runs', async () => {
  const saving = Promise.withResolvers<unknown>()
  addTransaction.mockReturnValueOnce(saving.promise)
  const user = userEvent.setup()
  useChosenPerson.setState({ chosen: 'ali' })
  const { rerender } = render(page())
  act(() =>
    useOpenForm.setState({
      open: { form: 'settle', personId: 'ali', currency: 'TMT' },
      requests: 1,
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Record' }))

  stored.balances = [{ ...ali, debt: 20_000 }]
  rerender(page())
  expect(field('Amount, TMT').value).toBe('200.00')
  await user.click(screen.getByRole('button', { name: 'Record' }))

  expect(addTransaction).toHaveBeenCalledTimes(1)
  await act(async () => {
    saving.resolve({ id: 'repayment' })
    await saving.promise
  })
})
