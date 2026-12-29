import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { today } from '@/shared/date/calendar-date'
import { useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { runAction, useUndoStore } from '@/shared/undo/undo-store'
import { useWalletsCommands } from '../commands'
import { useChosenWallet } from '../stores/chosen-wallet'
import { WalletsPage } from './wallets-page'
import { pick, shownIn } from '@/shared/ui/test-pick'

// The live queries and the wallets table need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  wallets: undefined as unknown[] | undefined,
  rates: [] as { currency: string; rate: number; startDate: string }[],
  debts: [] as unknown[],
  uses: { hasTransactions: 0, inHeader: 0 },
}))
const saveWallet = vi.hoisted(() => vi.fn<(draft: unknown) => Promise<string>>())
const moveWallet = vi.hoisted(() => vi.fn<(id: string, direction: string) => Promise<void>>())
const archiveWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const unarchiveWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<void>>())
const deleteWallet = vi.hoisted(() => vi.fn<(id: string) => Promise<unknown>>())
const restoreWallet = vi.hoisted(() => vi.fn<(row: unknown) => Promise<void>>())

const countWallet = vi.hoisted(() =>
  vi.fn<(count: unknown) => Promise<{ id: string; amount: number } | undefined>>(),
)
const undoAdd = vi.hoisted(() => vi.fn<(added: unknown) => Promise<void>>())

const walletsQuery = vi.hoisted(() => ({}))
const debtBalancesQuery = vi.hoisted(() => ({}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => {
    if (query === debtBalancesQuery) {
      return stored.debts
    }
    return query === walletsQuery ? stored.wallets : stored.rates
  },
  useLiveAnswer: (query: object | undefined) => ({
    rows: query && [stored.uses],
    isCurrent: true,
  }),
}))
vi.mock('@/db/debts', () => ({ debtBalancesQuery }))
vi.mock('@/db/transactions', () => ({ undoAdd }))
vi.mock('@/db/wallets', () => ({
  countWallet,
  saveWallet,
  moveWallet,
  archiveWallet,
  unarchiveWallet,
  deleteWallet,
  restoreWallet,
  walletsQuery,
  walletUsesQuery: () => ({}),
}))
vi.mock('@/db/rates', () => ({ ratesQuery: {} }))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: '/wallets' } }),
}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))

const wallet = (
  id: string,
  name: string,
  currency: string,
  balance: number,
  openingBalance = balance,
) => ({
  id,
  name,
  currency,
  openingBalance,
  balance,
  archived: 0,
})

beforeEach(() => {
  stored.wallets = []
  stored.rates = []
  stored.debts = []
  stored.uses = { hasTransactions: 0, inHeader: 0 }
  saveWallet.mockReset().mockResolvedValue('saved-id')
  moveWallet.mockReset().mockResolvedValue()
  archiveWallet.mockReset().mockResolvedValue()
  unarchiveWallet.mockReset().mockResolvedValue()
  deleteWallet.mockReset().mockResolvedValue({ id: '2', name: 'Card' })
  restoreWallet.mockReset().mockResolvedValue()
  countWallet.mockReset().mockResolvedValue({ id: 'correction-1', amount: -1250 })
  undoAdd.mockReset().mockResolvedValue()
  useUndoStore.setState({ message: undefined })
  useChosenWallet.setState({ chosen: undefined })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the list', () => {
  it('shows nothing until the database has answered', () => {
    stored.wallets = undefined
    const { container } = render(<WalletsPage />)
    expect(container.textContent).toBe('')
  })

  it('says there are no wallets and how to begin', () => {
    render(<WalletsPage />)
    expect(screen.getByText('No wallets yet')).toBeTruthy()
    expect(
      screen.getByText(
        (_, element) => element?.matches('p') === true && element.textContent.startsWith('Press'),
      ).textContent,
    ).toBe('Press Ctrl+B N to add cash, a card or an envelope.')
    expect(screen.getByLabelText('Total').textContent).toBe('0.00 TMT')
  })

  it('shows each balance in its currency, negative ones with a minus sign', () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 184_050), wallet('2', 'Card', 'TMT', -2500)]
    render(<WalletsPage />)
    const rows = screen.getAllByRole('button', { pressed: false })
    expect(rows.map((row) => row.textContent)).toEqual(['Cash1,840.50 TMT', 'Card−25.00 TMT'])
    expect(screen.getByLabelText('Total').textContent).toBe('1,815.50 TMT')
  })

  it('says a wallet in another currency has no rate, and names it as left out of the total', () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 1000), wallet('2', 'Savings', 'USD', 5000)]
    render(<WalletsPage />)
    expect(screen.getByRole('button', { name: /Savings/ }).textContent).toContain('no rate')
    expect(screen.getByRole('button', { name: /Cash/ }).textContent).not.toContain('no rate')
    expect(screen.getByLabelText('Total').textContent).toBe('10.00 TMT')
    expect(screen.getByText('USD not included, no rate.')).toBeTruthy()
  })

  it('shows what a wallet is worth in the main currency and the rate used, and counts it', () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 1000), wallet('2', 'Savings', 'USD', 31_240)]
    stored.rates = [{ currency: 'USD', rate: 19.5, startDate: '2026-01-01' }]
    render(<WalletsPage />)
    expect(screen.getByRole('button', { name: /Savings/ }).textContent).toBe(
      'Savings312.40 USD6,091.80 TMT at 19.5',
    )
    expect(screen.getByLabelText('Total').textContent).toBe('6,101.80 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('takes the rate of the new day into the total at midnight', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 20, 23, 59, 30) })
    stored.wallets = [wallet('2', 'Savings', 'USD', 1000)]
    stored.rates = [
      { currency: 'USD', rate: 19.5, startDate: '2026-12-01' },
      { currency: 'USD', rate: 20, startDate: '2026-12-21' },
    ]
    render(<WalletsPage />)
    expect(screen.getByLabelText('Total').textContent).toBe('195.00 TMT')

    act(() => {
      vi.advanceTimersByTime(2 * 60_000)
    })

    expect(screen.getByLabelText('Total').textContent).toBe('200.00 TMT')
  })

  it('leads from the message about a missing rate to the rates in Settings', () => {
    stored.wallets = [wallet('2', 'Savings', 'USD', 5000)]
    render(<WalletsPage />)
    expect(screen.getByRole('link', { name: 'Add a rate' }).getAttribute('href')).toBe('/settings')
  })

  it('leaves archived wallets out of the total and the message', () => {
    stored.wallets = [
      wallet('1', 'Cash', 'TMT', 1000),
      { ...wallet('2', 'Old', 'TMT', 400), archived: 1 },
      { ...wallet('3', 'Old dollars', 'USD', 400), archived: 1 },
    ]
    render(<WalletsPage />)
    expect(screen.getByLabelText('Total').textContent).toBe('10.00 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('shows a negative total in red', () => {
    stored.wallets = [wallet('1', 'Card', 'TMT', -2500)]
    render(<WalletsPage />)
    expect(screen.getByLabelText('Total').textContent).toBe('−25.00 TMT')
    expect(within(screen.getByLabelText('Total')).getByText('−25.00 TMT').className).toContain(
      'text-danger',
    )
  })

  it('does not warn when every wallet counts', () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 1000)]
    render(<WalletsPage />)
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('chooses the wallet above or below with the arrow keys, and moves the focus', async () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0), wallet('2', 'Card', 'TMT', 0)]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))
    expect(useChosenWallet.getState().chosen).toBe('1')

    await user.keyboard('{ArrowDown}')
    expect(useChosenWallet.getState().chosen).toBe('2')
    expect(screen.getByRole('button', { name: /Card/ }).matches(':focus')).toBe(true)

    await user.keyboard('{ArrowDown}')
    expect(useChosenWallet.getState().chosen).toBe('2')
    await user.keyboard('{ArrowUp}')
    expect(useChosenWallet.getState().chosen).toBe('1')
  })

  it('leaves Alt and the arrows to the command that moves a wallet', async () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0), wallet('2', 'Card', 'TMT', 0)]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')
    expect(useChosenWallet.getState().chosen).toBe('1')
  })
})

const debts = () => screen.queryByRole('link', { name: /Owed to you/ })

describe('the totals of the debts', () => {
  beforeEach(() => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 1000)]
  })

  it('are not there when nobody owes anything', () => {
    render(<WalletsPage />)
    expect(debts()).toBeNull()
  })

  it('are one link to the Debts page, and no part of the total of the wallets', () => {
    stored.rates = [{ currency: 'USD', rate: 19.5, startDate: '2026-01-01' }]
    stored.debts = [
      { currency: 'TMT', debt: 35_000 },
      { currency: 'USD', debt: -12_000 },
    ]
    render(<WalletsPage />)
    expect(debts()?.textContent).toBe('Owed to you350.00 TMTOwed by you2,340.00 TMT')
    expect(debts()?.getAttribute('href')).toBe('/debts')
    expect(screen.getByLabelText('Total').textContent).toBe('10.00 TMT')
  })

  it('name a currency with no rate', () => {
    stored.debts = [{ currency: 'USD', debt: -12_000 }]
    render(<WalletsPage />)
    expect(debts()?.textContent).toBe('Owed to you0.00 TMTOwed by you0.00 TMT')
    expect(screen.getByText('USD not included, no rate.')).toBeTruthy()
  })
})

async function openNewForm() {
  const user = userEvent.setup()
  render(<WalletsPage />)
  await user.click(screen.getByRole('button', { name: /New/ }))
  return user
}

describe('the form for a new wallet', () => {
  it('opens focused on the name, with the main currency chosen', async () => {
    await openNewForm()
    expect(screen.getByLabelText('Name').matches(':focus')).toBe(true)
    expect(shownIn(screen.getByLabelText('Currency'))).toBe('TMT, Turkmen manat')
  })

  it('saves with Enter, and shows the new wallet as chosen', async () => {
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Name'), 'Cash{Enter}')
    expect(saveWallet).toHaveBeenCalledWith({
      id: undefined,
      name: 'Cash',
      currency: 'TMT',
      openingBalance: 0,
    })
    await waitFor(() => expect(useChosenWallet.getState().chosen).toBe('saved-id'))
  })

  it('reads the balance with a comma and a minus, in the chosen currency', async () => {
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Name'), 'Card')
    await pick(user, screen.getByLabelText('Currency'), /^USD/)
    await user.type(screen.getByLabelText('Opening balance'), '-12,5{Enter}')
    expect(saveWallet).toHaveBeenCalledWith(
      expect.objectContaining({ currency: 'USD', openingBalance: -1250 }),
    )
  })

  it('refuses an empty name with a reason and saves nothing', async () => {
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Opening balance'), '5{Enter}')
    expect(screen.getByText('Type a name.')).toBeTruthy()
    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBe('true')
    expect(saveWallet).not.toHaveBeenCalled()
  })

  it.each(['1.840', 'abc'])('refuses the balance %j and keeps it in the field', async (text) => {
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Name'), 'Cash')
    await user.type(screen.getByLabelText('Opening balance'), text + '{Enter}')
    expect(screen.getByLabelText('Opening balance').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText<HTMLInputElement>('Opening balance').value).toBe(text)
    expect(saveWallet).not.toHaveBeenCalled()
  })

  it('says when the name is used, and takes the reason away once typing goes on', async () => {
    saveWallet.mockRejectedValueOnce(new NameTakenError('Another wallet already has this name.'))
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Name'), 'Cash{Enter}')
    expect(await screen.findByText('Another wallet already has this name.')).toBeTruthy()

    await user.type(screen.getByLabelText('Name'), '2')
    expect(screen.queryByText('Another wallet already has this name.')).toBeNull()
  })

  it('says when saving failed for another reason', async () => {
    saveWallet.mockRejectedValueOnce(new Error('disk full'))
    const user = await openNewForm()
    await user.type(screen.getByLabelText('Name'), 'Cash{Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('could not be saved')
  })
})

describe('the form for an existing wallet', () => {
  it('shows its values, and saves a changed opening balance to the same wallet', async () => {
    stored.wallets = [wallet('1', 'Cash', 'USD', 500, -184_050)]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))

    const pane = within(screen.getByRole('region', { name: 'Wallet' }))
    expect(pane.getByRole('heading', { name: 'Cash' })).toBeTruthy()
    expect(pane.getByLabelText<HTMLInputElement>('Name').value).toBe('Cash')
    expect(shownIn(pane.getByLabelText('Currency'))).toBe('USD, US dollar')
    expect(pane.getByLabelText<HTMLInputElement>('Opening balance').value).toBe('-1840.50')

    await user.clear(pane.getByLabelText('Opening balance'))
    await user.type(pane.getByLabelText('Opening balance'), '20{Enter}')
    expect(saveWallet).toHaveBeenCalledWith({
      id: '1',
      name: 'Cash',
      currency: 'USD',
      openingBalance: 2000,
    })
  })

  it('shows the balance beside the name, and saves the opening balance it had', async () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 7500, 10_000)]
    saveWallet.mockResolvedValue('1')
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))

    const pane = within(screen.getByRole('region', { name: 'Wallet' }))
    expect(pane.getByText('75.00 TMT')).toBeTruthy()
    expect(pane.getByLabelText<HTMLInputElement>('Opening balance').value).toBe('100.00')

    await user.click(pane.getByRole('button', { name: 'Save' }))
    expect(saveWallet).toHaveBeenLastCalledWith({
      id: '1',
      name: 'Cash',
      currency: 'TMT',
      openingBalance: 10_000,
    })
    await user.type(pane.getByLabelText('Name'), 's{Enter}')
    expect(saveWallet).toHaveBeenLastCalledWith({
      id: '1',
      name: 'Cashs',
      currency: 'TMT',
      openingBalance: 10_000,
    })
  })

  it('acts as if nothing is chosen when the chosen wallet is deleted in another tab', async () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0), wallet('2', 'Card', 'TMT', 0)]
    const user = userEvent.setup()
    const { rerender } = render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Card/ }))

    stored.wallets = [wallet('1', 'Cash', 'TMT', 0)]
    rerender(<WalletsPage />)
    const pane = screen.getByRole('region', { name: 'Wallet', hidden: true })
    expect(within(pane).queryByLabelText('Name')).toBeNull()
    expect(pane.textContent).toBe('Choose a wallet, or press Ctrl+B N to add one.')
    // The pane around the list is what hides, and it has no role of its own.
    // eslint-disable-next-line testing-library/no-node-access
    const listPane = screen.getByRole('region', { name: 'Wallets' }).closest('[data-pane]')!
    expect(listPane.className).not.toMatch(/(^| )hidden/)
  })

  it('goes back to the list on a phone', async () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0)]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))
    await user.click(screen.getByRole('button', { name: 'Wallets' }))
    expect(useChosenWallet.getState().chosen).toBeUndefined()
  })
})

const choose = async (name: RegExp) => {
  stored.wallets = [
    wallet('1', 'Cash', 'TMT', 0),
    wallet('2', 'Card', 'TMT', 0),
    wallet('3', 'Savings', 'TMT', 0),
  ]
  const user = userEvent.setup()
  render(<WalletsPage />)
  await user.click(screen.getByRole('button', { name }))
  return { user, pane: within(screen.getByRole('region', { name: 'Wallet' })) }
}

describe('moving a wallet with the buttons', () => {
  it('moves the chosen wallet up or down', async () => {
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Move up' }))
    await user.click(pane.getByRole('button', { name: 'Move down' }))
    expect(moveWallet.mock.calls).toEqual([
      ['2', 'up'],
      ['2', 'down'],
    ])
  })

  it('says so when the move fails', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    moveWallet.mockRejectedValueOnce(new Error('disk full'))
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Move up' }))
    expect(useUndoStore.getState().message?.text).toBe('Could not move the wallet.')
  })

  it('turns Move up off for the first wallet and Move down for the last', async () => {
    const first = await choose(/Cash/)
    expect(first.pane.getByRole('button', { name: 'Move up' }).hasAttribute('disabled')).toBe(true)
    expect(first.pane.getByRole('button', { name: 'Move down' }).hasAttribute('disabled')).toBe(
      false,
    )
    cleanup()
    const last = await choose(/Savings/)
    expect(last.pane.getByRole('button', { name: 'Move down' }).hasAttribute('disabled')).toBe(true)
  })

  it('counts only wallets that are not archived as neighbours', async () => {
    stored.wallets = [
      wallet('1', 'Cash', 'TMT', 0),
      { ...wallet('2', 'Old', 'TMT', 0), archived: 1 },
      wallet('3', 'Savings', 'TMT', 0),
    ]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Savings/ }))
    const pane = within(screen.getByRole('region', { name: 'Wallet' }))
    expect(pane.getByRole('button', { name: 'Move up' }).hasAttribute('disabled')).toBe(false)
    expect(pane.getByRole('button', { name: 'Move down' }).hasAttribute('disabled')).toBe(true)
  })

  it('has no move buttons in the form for a new wallet', async () => {
    await openNewForm()
    expect(screen.queryByRole('button', { name: 'Move up' })).toBeNull()
  })
})

const archived = (id: string, name: string, currency = 'TMT') => ({
  ...wallet(id, name, currency, 0),
  archived: 1,
})

describe('archived wallets', () => {
  it('leave the list and the total, and wait in a folded section with their count', () => {
    stored.wallets = [
      wallet('1', 'Cash', 'TMT', 1000),
      archived('2', 'Old', 'USD'),
      archived('3', 'Jar'),
    ]
    render(<WalletsPage />)
    screen.getByText('Archived (2)')
    const section = screen.getByRole('group')
    expect(section.hasAttribute('open')).toBe(false)
    expect(
      within(section)
        .getAllByRole('button', { pressed: false })
        .map((b) => b.textContent),
    ).toEqual(
      expect.arrayContaining([expect.stringContaining('Old'), expect.stringContaining('Jar')]),
    )
    expect(screen.getByLabelText('Total').textContent).toBe('10.00 TMT')
    expect(screen.queryByText(/not included/)).toBeNull()
  })

  it('have no section when there are none', () => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 1000)]
    render(<WalletsPage />)
    expect(screen.queryByText(/Archived/)).toBeNull()
  })

  it('do not count as wallets, so the page says there are none and the section stays below', () => {
    stored.wallets = [archived('1', 'Old')]
    render(<WalletsPage />)
    expect(screen.getByText('No wallets yet')).toBeTruthy()
    expect(
      screen.getByText(
        (_, element) => element?.matches('p') === true && element.textContent.startsWith('Press'),
      ).textContent,
    ).toBe('Press Ctrl+B N to add cash, a card or an envelope.')
    expect(screen.getByText('Archived (1)')).toBeTruthy()
    expect(screen.getAllByRole('list')).toHaveLength(1)
  })

  it('show only the name and Bring back, with no form to edit', async () => {
    stored.wallets = [archived('1', 'Old')]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByText('Archived (1)'))
    await user.click(screen.getByRole('button', { name: /Old/ }))

    const pane = within(screen.getByRole('region', { name: 'Wallet' }))
    expect(pane.getByRole('heading', { name: 'Old' })).toBeTruthy()
    expect(pane.queryByLabelText('Name')).toBeNull()
    expect(pane.queryByRole('button', { name: 'Save' })).toBeNull()
    expect(pane.queryByRole('button', { name: 'Archive' })).toBeNull()

    await user.click(pane.getByRole('button', { name: 'Bring back' }))
    expect(unarchiveWallet).toHaveBeenCalledWith('1')
  })
})

describe('archiving from the pane', () => {
  it('archives the chosen wallet and offers Undo, which brings it back', async () => {
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Archive' }))
    expect(archiveWallet).toHaveBeenCalledWith('2')
    expect(useUndoStore.getState().message?.text).toBe('Wallet archived.')

    await useUndoStore.getState().message?.action?.()
    expect(unarchiveWallet).toHaveBeenCalledWith('2')
  })

  it('says why when Undo is refused because the wallet is gone', async () => {
    unarchiveWallet.mockRejectedValueOnce(
      new IntegrityError('This no longer exists. It may have been deleted in another tab.'),
    )
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Archive' }))
    await runAction(useUndoStore.getState().message!.action!)
    expect(useUndoStore.getState().message?.text).toBe(
      'Not undone. This no longer exists. It may have been deleted in another tab.',
    )
  })

  it('says why when it is refused, without the text for a used name', async () => {
    archiveWallet.mockRejectedValueOnce(
      new IntegrityError('A wallet with money in it cannot be archived.'),
    )
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Archive' }))
    expect(useUndoStore.getState().message).toEqual({
      text: 'A wallet with money in it cannot be archived.',
      action: undefined,
    })
    expect(screen.queryByText('Another wallet already has this name.')).toBeNull()
  })
})

describe('deleting from the pane', () => {
  it('deletes at once with no question, shows the list again and offers Undo', async () => {
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Delete' }))
    expect(deleteWallet).toHaveBeenCalledWith('2')
    expect(useChosenWallet.getState().chosen).toBeUndefined()
    expect(useUndoStore.getState().message?.text).toBe('Wallet deleted.')
  })

  it('puts the same row back on Undo', async () => {
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Delete' }))
    await useUndoStore.getState().message?.action?.()
    expect(restoreWallet).toHaveBeenCalledWith({ id: '2', name: 'Card' })
  })

  it('says so when Undo is refused because the name is used again', async () => {
    restoreWallet.mockRejectedValueOnce(new NameTakenError('Another wallet already has this name.'))
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Delete' }))
    await useUndoStore.getState().message?.action?.()
    expect(useUndoStore.getState().message?.text).toBe(
      'Not undone. Another wallet already has this name.',
    )
  })
})

describe('a wallet that cannot be deleted', () => {
  it('keeps the key on its dimmed Delete, and prefix x does nothing', async () => {
    stored.uses = { hasTransactions: 1, inHeader: 0 }
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0)]
    useChosenWallet.setState({ chosen: '1' })
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.keyboard('{Control>}b{/Control}')
    const button = screen.getByRole('button', { name: 'Delete' })
    expect(button).toHaveProperty('disabled', true)
    expect(button.textContent.trim()).toBe('Delete X')
    await user.keyboard('x')
    expect(deleteWallet).not.toHaveBeenCalled()
  })

  it('has a live Delete once its last transaction is gone, without being chosen again', () => {
    stored.uses = { hasTransactions: 1, inHeader: 0 }
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0)]
    useChosenWallet.setState({ chosen: '1' })
    const { rerender } = render(<WalletsPage />)
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', true)

    stored.uses = { hasTransactions: 0, inHeader: 0 }
    rerender(<WalletsPage />)
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', false)
    expect(screen.queryByText(/Cannot be deleted/)).toBeNull()
  })

  it('says at the bottom why, when the database refuses what this tab has not heard of', async () => {
    const reason = 'This wallet has transactions, so it cannot be deleted.'
    deleteWallet.mockRejectedValueOnce(new IntegrityError(reason))
    const { user, pane } = await choose(/Card/)
    await user.click(pane.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe(reason))
  })
})

describe('saving a wallet that cannot be changed', () => {
  it('shows the reason, not the text for a used name', async () => {
    saveWallet.mockRejectedValueOnce(new IntegrityError('An archived wallet cannot be changed.'))
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0)]
    const user = userEvent.setup()
    render(<WalletsPage />)
    await user.click(screen.getByRole('button', { name: /Cash/ }))
    await user.type(screen.getByLabelText('Name'), 'x{Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('An archived wallet cannot be changed.')
    expect(screen.queryByText('Another wallet already has this name.')).toBeNull()
  })
})

function WithCommands() {
  useWalletsCommands()
  usePaneCommands()
  useShortcutListener('/wallets')
  return <WalletsPage />
}

const prefix = (user: ReturnType<typeof userEvent.setup>, key: string) =>
  user.keyboard(`{Control>}b{/Control}${key}`)
// happy-dom's `:focus` does not match a select, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: HTMLElement) => document.activeElement === element
const badge = (number: string) => screen.getByText(number, { selector: '[data-pane] > span' })

describe('panes', () => {
  beforeEach(() => {
    stored.wallets = [wallet('1', 'Cash', 'TMT', 0), wallet('2', 'Card', 'TMT', 0)]
  })

  it('opens in the list, on the first wallet, or on the chosen one', () => {
    render(<WithCommands />)
    expect(hasFocus(screen.getByRole('button', { name: /Cash/ }))).toBe(true)
    cleanup()

    useChosenWallet.setState({ chosen: '2' })
    render(<WithCommands />)
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(true)
  })

  it('moves into the form of the chosen wallet with prefix 2, and back to the row with prefix 1', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{ArrowDown}')

    await prefix(user, '2')
    expect(hasFocus(screen.getByLabelText('Name'))).toBe(true)
    await user.tab()
    await prefix(user, '1')
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(true)
    await prefix(user, '2')
    expect(hasFocus(screen.getByLabelText('Currency'))).toBe(true)
  })

  it('shows pane 2 dimmed with no wallet chosen, where prefix 2 and prefix Tab do nothing', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    const cash = screen.getByRole('button', { name: /Cash/ })

    await user.keyboard('{Control>}b{/Control}')
    expect(badge('2').className).toContain('border-dashed')
    expect(badge('1').className).not.toContain('border-dashed')
    await user.keyboard('2')
    expect(hasFocus(cash)).toBe(true)
    await prefix(user, '{Tab}')
    expect(hasFocus(cash)).toBe(true)
  })

  it('moves into the form of a wallet with Enter on its row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.keyboard('{Enter}')
    expect(useChosenWallet.getState().chosen).toBe('1')
    expect(hasFocus(screen.getByLabelText('Name'))).toBe(true)
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Cash')
  })

  it('makes the list one Tab stop, which the arrows move through', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.tab()
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(false)
    await user.tab({ shift: true })
    expect(hasFocus(screen.getByRole('button', { name: /Cash/ }))).toBe(true)
    await user.keyboard('{ArrowDown}')
    await user.tab()
    await user.tab({ shift: true })
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(true)
  })

  it.each([
    ['the first wallet', '1', '{Alt>}{ArrowUp}{/Alt}'],
    ['the last wallet', '2', '{Alt>}{ArrowDown}{/Alt}'],
    ['an archived wallet', '3', '{Alt>}{ArrowUp}{/Alt}'],
    ['an archived wallet', '3', '{Alt>}{ArrowDown}{/Alt}'],
    ['no chosen wallet', undefined, '{Alt>}{ArrowUp}{/Alt}'],
    ['no chosen wallet', undefined, '{Alt>}{ArrowDown}{/Alt}'],
  ])('changes nothing with %s (%s) and %s', async (_, chosen, keys) => {
    stored.wallets = [...stored.wallets!, { ...wallet('3', 'Old', 'TMT', 0), archived: 1 }]
    useChosenWallet.setState({ chosen })
    const user = userEvent.setup()
    render(<WithCommands />)
    const name = { '2': /Card/, '3': /Old/ }[chosen ?? ''] ?? /Cash/
    if (chosen === '3') {
      await user.click(screen.getByText(/^Archived \(/))
    }
    const row = screen.getByRole('button', { name })
    act(() => row.focus())

    await user.keyboard(keys)

    expect(moveWallet).not.toHaveBeenCalled()
    expect(useChosenWallet.getState().chosen).toBe(chosen)
    expect(hasFocus(row)).toBe(true)
  })

  it.each([
    ['the first', '1', /Cash/, 'ArrowUp'],
    ['the last', '2', /Card/, 'ArrowDown'],
  ])('keeps the key of a move from the browser on %s wallet', (_, chosen, name, key) => {
    useChosenWallet.setState({ chosen })
    render(<WithCommands />)

    const taken = !fireEvent.keyDown(screen.getByRole('button', { name }), { key, altKey: true })

    expect(taken).toBe(true)
    expect(moveWallet).not.toHaveBeenCalled()
  })

  it('shows the keys of the chosen wallet in the list and in the form', async () => {
    useChosenWallet.setState({ chosen: '1' })
    const user = userEvent.setup()
    render(<WithCommands />)

    for (const number of ['1', '2']) {
      await prefix(user, number)
      await user.keyboard('{Control>}b{/Control}')
      // The key stands in the text of its button, and is no part of its name.
      expect(
        ['Count', 'Archive', 'Delete'].map((name) =>
          screen.getByRole('button', { name }).textContent.at(-1),
        ),
      ).toEqual(['M', 'A', 'X'])
      await user.keyboard('{Escape}')
    }
  })

  it('opens the form for a new wallet with prefix n, with the keyboard in it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await prefix(user, 'n')
    expect(screen.getByRole('heading', { name: 'New wallet' })).toBeTruthy()
    expect(hasFocus(screen.getByLabelText('Name'))).toBe(true)
    await user.tab()
    await prefix(user, '1')
    await prefix(user, 'n')
    expect(hasFocus(screen.getByLabelText('Currency'))).toBe(true)
  })

  it('keeps the keyboard in the form after adding a wallet', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'n')
    // The page reads the new wallet as the save ends.
    stored.wallets = [...stored.wallets!, wallet('saved-id', 'Savings', 'TMT', 0)]
    await user.type(screen.getByLabelText('Name'), 'Savings{Enter}')

    expect(await screen.findByRole('heading', { name: 'Savings' })).toBeTruthy()
    expect(hasFocus(screen.getByLabelText('Name'))).toBe(true)
  })

  it('keeps the keyboard in the form after saving a wallet', async () => {
    const user = userEvent.setup()
    saveWallet.mockResolvedValueOnce('1')
    render(<WithCommands />)
    await user.keyboard('{Enter}')
    await user.type(screen.getByLabelText('Name'), 'y{Enter}')
    expect(saveWallet).toHaveBeenCalled()
    expect(hasFocus(screen.getByLabelText('Name'))).toBe(true)
  })

  it('puts the keyboard in the list when the wallet in the form is deleted', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{ArrowDown}{Enter}')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(useChosenWallet.getState().chosen).toBeUndefined())
    // The mocked database still has the wallet, so its row is still there to go back to.
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(true)
  })

  it('names the prefix key in the text of the empty pane, and shows the key of New only while armed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    const empty = screen.getByRole('region', { name: 'Wallet', hidden: true })
    expect(empty.textContent).toBe('Choose a wallet, or press Ctrl+B N to add one.')
    expect(screen.getByRole('button', { name: /New/ }).textContent).toBe(' New ')

    await user.keyboard('{Control>}b{/Control}')
    expect(screen.getByRole('button', { name: /New/ }).textContent).toBe(' New N')
    act(() => useCommandStore.setState({ armed: false }))
  })
})

const openCount = async () => {
  const user = userEvent.setup()
  render(<WithCommands />)
  await user.keyboard('{Enter}')
  await prefix(user, 'm')
  return user
}
const countedField = () => screen.getByLabelText<HTMLInputElement>('Really in it')
const difference = () => within(screen.getByRole('form', { name: 'Count' })).getByRole('status')
const countButton = () => screen.getByRole('button', { name: /^Count/ })

describe('counting a wallet', () => {
  beforeEach(() => {
    stored.wallets = [
      wallet('1', 'Cash', 'TMT', 41_250),
      wallet('2', 'Card', 'TMT', 0),
      { ...wallet('3', 'Old', 'TMT', 0), archived: 1 },
    ]
  })

  it('records what is typed by keyboard, dated today, with an undo that deletes it', async () => {
    const user = await openCount()
    expect(hasFocus(countedField())).toBe(true)
    expect(difference().textContent).toBe('—')

    await user.keyboard('300+80+20')
    expect(difference().textContent).toBe('−12.50 TMT')
    await user.keyboard('{Enter}')

    expect(countWallet.mock.calls).toEqual([[{ walletId: '1', counted: 40_000, date: today() }]])
    expect(saveWallet).not.toHaveBeenCalled()
    expect(useUndoStore.getState().message?.text).toBe('Correction of −12.50 TMT recorded')
    expect(hasFocus(countButton())).toBe(true)

    await useUndoStore.getState().message?.action?.()
    expect(undoAdd).toHaveBeenCalledWith({ id: 'correction-1', amount: -1250 })
  })

  it('says that the wallet agrees, with nothing to undo', async () => {
    countWallet.mockResolvedValueOnce(undefined)
    const user = await openCount()
    await user.keyboard('412.50')
    expect(difference().textContent).toBe('Agrees')
    await user.keyboard('{Enter}')
    expect(useUndoStore.getState().message).toEqual({
      text: 'Cash agrees. Nothing recorded.',
      action: undefined,
    })
  })

  it.each(['12abc', '1.234'])('keeps %s with the reason, and records nothing', async (text) => {
    const user = await openCount()
    await user.keyboard(text + '{Enter}')
    expect(countedField().value).toBe(text)
    expect(countedField().getAttribute('aria-invalid')).toBe('true')
    expect(difference().textContent).toMatch(/^(not a number|at most 2 decimals)/)
    expect(countWallet).not.toHaveBeenCalled()
  })

  it('does not take an empty field as an empty wallet', async () => {
    const user = await openCount()
    await user.keyboard('{Enter}')
    expect(countWallet).not.toHaveBeenCalled()
  })

  it('closes on Esc, with the keyboard back on Count', async () => {
    const user = await openCount()
    await user.keyboard('400{Escape}')
    expect(screen.queryByRole('form', { name: 'Count' })).toBeNull()
    expect(hasFocus(countButton())).toBe(true)
    expect(countWallet).not.toHaveBeenCalled()

    await user.click(countButton())
    expect(countedField().value).toBe('')
  })

  it('keeps what was typed when it is refused, with the reason', async () => {
    countWallet.mockRejectedValueOnce(new IntegrityError('No USD rate on 23 Dec'))
    const user = await openCount()
    await user.keyboard('400{Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('No USD rate on 23 Dec')
    expect(countedField().value).toBe('400')

    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Count' })).toBeNull())
  })

  it('says that a count failed with no reason, and to try again', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {})
    countWallet.mockRejectedValueOnce(new Error('disk full'))
    const user = await openCount()
    await user.keyboard('400{Enter}')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The count could not be recorded. Try again.')
  })

  it('dims Record and takes no second press until the count ends', async () => {
    const counting = Promise.withResolvers<undefined>()
    countWallet.mockReturnValueOnce(counting.promise)
    const user = await openCount()
    await user.keyboard('400')
    const record = screen.getByRole<HTMLButtonElement>('button', { name: 'Record' })

    await user.click(record)
    expect(record.getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(record.disabled).toBe(false)
    await user.click(record)
    await user.type(countedField(), '{Enter}')
    expect(countWallet).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('form', { name: 'Count' })).toBeTruthy()

    counting.resolve(undefined)
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Count' })).toBeNull())
  })

  it('does not stay open for the next wallet', async () => {
    const user = await openCount()
    await user.click(screen.getByRole('button', { name: /Card/ }))
    expect(screen.queryByRole('form', { name: 'Count' })).toBeNull()
    expect(hasFocus(screen.getByRole('button', { name: /Card/ }))).toBe(true)
  })

  it('is not there for an archived or a new wallet', () => {
    useChosenWallet.setState({ chosen: '3' })
    render(<WithCommands />)
    expect(screen.queryByRole('button', { name: /^Count/ })).toBeNull()
    act(() => useChosenWallet.setState({ chosen: 'new' }))
    expect(screen.queryByRole('button', { name: /^Count/ })).toBeNull()
  })
})
