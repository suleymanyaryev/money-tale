import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/db/integrity'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useBatch } from '../stores/batch'
import { TransactionsPage } from './transactions-page'

const queries = vi.hoisted(() => ({ wallets: {}, categories: {}, month: {}, batch: {} }))
const stored = vi.hoisted(() => ({
  wallets: [] as unknown[],
  categories: [] as unknown[],
  month: [] as unknown[],
  batch: [] as unknown[],
  settings: Object.fromEntries<string>([]),
}))
// A live query rerenders its component when the stored rows change, which the mock imitates.
const live = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = { version: 0 }
  return {
    state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    changed: () => {
      state.version++
      for (const listener of listeners) {
        listener()
      }
    },
  }
})
vi.mock('@/db/use-live-query', async () => {
  const { useSyncExternalStore } = await import('react')
  return {
    useLiveQuery: (query: unknown) => {
      useSyncExternalStore(live.subscribe, () => live.state.version)
      if (query instanceof Object && 'setting' in query) {
        const value = stored.settings[query.setting as string]
        return value === undefined ? [] : [{ value }]
      }
      return (Object.keys(queries) as (keyof typeof queries)[])
        .map((name) => (query === queries[name] ? stored[name] : undefined))
        .find(Boolean)
    },
  }
})
const saveSetting = vi.hoisted(() => vi.fn())
vi.mock('@/db/settings', () => ({
  settingQuery: (setting: string) => ({ setting }),
  saveSetting,
}))
const addTransaction = vi.hoisted(() => vi.fn())
vi.mock('@/db/transactions', () => ({
  transactionsOfMonthQuery: () => queries.month,
  transactionsByIdsQuery: () => queries.batch,
  addTransaction,
}))
vi.mock('@/db/wallets', () => ({ walletsQuery: queries.wallets }))
vi.mock('@/db/categories', () => ({ categoriesQuery: queries.categories }))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

const wallet = (id: string, name: string, balance: number, extra = {}) => ({
  id,
  name,
  currency: 'TMT',
  balance,
  archived: 0,
  ...extra,
})
const category = (id: string, name: string, extra = {}) => ({
  id,
  name,
  kind: 'expense',
  parent_id: null,
  icon: 'car',
  color: 'blue',
  archived: 0,
  ...extra,
})

/** What addTransaction would store and the live queries would then show. */
function saved(
  id: string,
  input: { amount: number; categoryId: string | null; date: string; walletId: string },
) {
  const sign = input.categoryId === 'salary' ? 1 : -1
  return {
    id,
    date: input.date,
    walletId: input.walletId,
    amount: sign * input.amount,
    rate: 1,
    categoryId: input.categoryId,
    note: '',
    toFinish: input.categoryId ? 0 : 1,
    createdAt: id,
  }
}

beforeEach(() => {
  stored.wallets = [wallet('cash', 'Cash', 100_000), wallet('card', 'Card', 5000)]
  stored.categories = [category('taxi', 'Taxi'), category('salary', 'Salary', { kind: 'income' })]
  stored.month = []
  stored.batch = []
  let count = 0
  addTransaction.mockReset().mockImplementation((draft: Parameters<typeof saved>[1]) => {
    const row = saved(`t${++count}`, draft)
    stored.month = [...stored.month, row]
    stored.batch = [...stored.batch, row]
    live.changed()
    return Promise.resolve({ id: row.id })
  })
  stored.settings = {}
  saveSetting.mockReset().mockImplementation((key: string, value: string) => {
    stored.settings = { ...stored.settings, [key]: value }
    live.changed()
    return Promise.resolve()
  })
  useBatch.setState({ ids: [] })
  useUndoStore.setState({ message: undefined })
})
afterEach(cleanup)

const quickLine = () => screen.getByRole('textbox', { name: 'Quick line' })

describe('opening', () => {
  it('shows nothing until the database has answered', () => {
    stored.month = undefined as never
    render(<TransactionsPage />)
    expect(screen.queryByRole('textbox', { name: 'Quick line' })).toBeNull()
  })

  it('has the cursor in the quick line, on today and the first wallet, with an empty batch', () => {
    render(<TransactionsPage />)

    expect(quickLine().matches(':focus')).toBe(true)
    expect(screen.getByLabelText('Date for all')).toHaveProperty('value', '2026-12-18')
    expect(screen.getByLabelText('Wallet, unless changed on a line')).toHaveProperty(
      'value',
      'cash',
    )
    expect(screen.getByText('Balance 1,000.00 TMT')).toBeTruthy()
    expect(screen.getByText('Nothing in this batch yet')).toBeTruthy()
    expect(screen.getByText('No transactions this month.')).toBeTruthy()
  })

  it('falls back to the first active wallet when the remembered one is archived', () => {
    stored.wallets = [wallet('old', 'Old', 0, { archived: 1 }), wallet('card', 'Card', 5000)]
    stored.settings = { 'add-pane-wallet': 'old' }
    render(<TransactionsPage />)

    expect(screen.getByLabelText('Wallet, unless changed on a line')).toHaveProperty(
      'value',
      'card',
    )
  })

  it('lists only active wallets to choose from', () => {
    stored.wallets = [wallet('old', 'Old', 0, { archived: 1 }), wallet('card', 'Card', 5000)]
    render(<TransactionsPage />)

    const options = within(screen.getByLabelText('Wallet, unless changed on a line')).getAllByRole(
      'option',
    )
    expect(options.map((option) => option.textContent)).toEqual(['Card'])
  })
})

describe('remembering', () => {
  it('opens on the remembered date, wallet and unsent text', () => {
    stored.settings = {
      'add-pane-date': '2026-12-03',
      'add-pane-wallet': 'card',
      'quick-line-text': '/taxi 20',
    }
    render(<TransactionsPage />)

    expect(screen.getByLabelText('Date for all')).toHaveProperty('value', '2026-12-03')
    expect(screen.getByLabelText('Wallet, unless changed on a line')).toHaveProperty(
      'value',
      'card',
    )
    expect(quickLine()).toHaveProperty('value', '/taxi 20')
  })

  it('saves the text on every change, and an empty text when it is cleared', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/ta')
    expect(saveSetting).toHaveBeenLastCalledWith('quick-line-text', '/ta')
    await user.keyboard('{Escape}')
    expect(saveSetting).toHaveBeenLastCalledWith('quick-line-text', '')
  })

  it('clears the saved text when a line is entered', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')

    expect(stored.settings['quick-line-text']).toBe('')
  })

  it('keeps the unsent text when the line is refused', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi{Enter}')

    expect(stored.settings['quick-line-text']).toBe('/taxi')
  })

  it('saves the date and the wallet when they are changed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(screen.getByRole('button', { name: 'Next day' }))
    await user.selectOptions(screen.getByLabelText('Wallet, unless changed on a line'), 'card')

    expect(stored.settings['add-pane-date']).toBe('2026-12-19')
    expect(stored.settings['add-pane-wallet']).toBe('card')
  })

  it('keeps the remembered date when today has moved on', () => {
    stored.settings = { 'add-pane-date': '2026-11-02' }
    render(<TransactionsPage />)

    expect(screen.getByLabelText('Date for all')).toHaveProperty('value', '2026-11-02')
  })
})

describe('entering a line', () => {
  it('saves it with the date and wallet of the pane, clears the line and shows it in the batch and the day card', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20+15+20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith({
      date: '2026-12-18',
      walletId: 'cash',
      amount: 5500,
      categoryId: 'taxi',
      note: '',
      toFinish: false,
    })
    expect(quickLine()).toHaveProperty('value', '')
    const batch = screen.getByRole('table', { name: 'Batch' })
    expect(within(batch).getByText('Taxi')).toBeTruthy()
    expect(within(batch).getByText('−55.00 TMT')).toBeTruthy()
    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('Taxi')).toBeTruthy()
    const row = within(card).getByRole('listitem')
    expect(within(row).getByText('−55.00 TMT').className).toContain('text-danger')
    // The day's total is the same, as it is the only line.
    expect(within(card).getAllByText('−55.00 TMT')).toHaveLength(2)
    expect(screen.getByText('1', { selector: 'b' })).toBeTruthy()
  })

  it('shows an income line as money in', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/salary 9000{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('+9,000.00 TMT').className).toContain('text-good')
  })

  it('marks a line with no category to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('No category')).toBeTruthy()
    expect(within(card).getByText('to finish')).toBeTruthy()
  })

  it('counts the lines and the money out of the batch', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '/salary 100{Enter}')
    await user.type(quickLine(), '/taxi 5{Enter}')

    expect(screen.getByText('3', { selector: 'b' })).toBeTruthy()
    expect(screen.getByText('25.00 TMT out')).toBeTruthy()
  })

  it('saves on the date the pane was set to', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(screen.getByRole('button', { name: 'Previous day' }))
    await user.type(quickLine(), '20{Enter}')

    expect(screen.getByText('Thursday 17 December', { selector: 'b' })).toBeTruthy()
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-17' }))
  })

  it('refuses a line it cannot read and says why, saving nothing', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi{Enter}')
    expect(screen.getByRole('status').textContent).toContain('Nothing saved. Add an amount')

    await user.type(quickLine(), ' /groceries 20{Enter}')
    expect(screen.getByRole('status').textContent).toContain(
      'Categories are added on the Categories page',
    )
    expect(addTransaction).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '/taxi /groceries 20')
  })

  it('keeps the line and shows the reason when saving is refused', async () => {
    addTransaction.mockRejectedValue(new IntegrityError('No USD rate on 18 Dec'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(screen.getByRole('status').textContent).toContain('Nothing saved. No USD rate on 18 Dec')
    expect(quickLine()).toHaveProperty('value', '20')
  })

  it('clears the line on Esc', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Escape}')

    expect(quickLine()).toHaveProperty('value', '')
  })
})

const box = () => within(screen.getByRole('region', { name: 'Reads as' }))

describe('the Reads as box', () => {
  it('shows each field with where it came from while the line is typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20+15 $card date:12-17 ?')

    expect(box().getByText('Category').nextSibling?.textContent).toBe('Taxityped')
    expect(box().getByText('Amount').nextSibling?.textContent).toBe('35.00 TMTtyped')
    expect(box().getByText('Wallet').nextSibling?.textContent).toBe('Cardtyped, this line')
    expect(box().getByText('Date').nextSibling?.textContent).toBe('Thursday 17 Decembertyped')
    expect(box().getByText('To finish').nextSibling?.textContent).toBe('yestyped')
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('shows the date and wallet set at the top, and no category as to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20')

    expect(box().getByText('Wallet').nextSibling?.textContent).toBe('Cashset at the top')
    expect(box().getByText('Date').nextSibling?.textContent).toBe(
      'Friday 18 Decemberset at the top',
    )
    expect(box().getByText('To finish').nextSibling?.textContent).toBe('yesno category')
  })

  it('is empty before anything is typed', () => {
    render(<TransactionsPage />)

    expect(box().getByText('Amount').nextSibling?.textContent).toBe('—')
    expect(box().queryByText('ready, Enter saves')).toBeNull()
  })

  it('marks a piece it cannot read in red with the reason', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato 20 @wife')

    const potato = box().getByText('potato')
    expect(potato.parentElement?.textContent).toContain('Items come next')
    expect(potato.parentElement?.className).toContain('text-danger')
    expect(box().getByText('@wife')).toBeTruthy()
    expect(box().queryByText('ready, Enter saves')).toBeNull()
  })
})

describe('entering the whole line', () => {
  it('saves a line wallet for that line only, and keeps the wallet at the top', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 $card ; at the door{Enter}')

    expect(addTransaction).toHaveBeenCalledWith({
      date: '2026-12-18',
      walletId: 'card',
      amount: 2000,
      categoryId: 'taxi',
      note: 'at the door',
      toFinish: false,
    })
    expect(screen.getByLabelText('Wallet, unless changed on a line')).toHaveProperty(
      'value',
      'cash',
    )
  })

  it('saves a line with no category as to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: null, toFinish: true }),
    )
  })

  it('saves a line dated away from the top on its own day and names that day', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 date:12-01{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-01' }))
    expect(useUndoStore.getState().message?.text).toBe('Saved on Tuesday 1 December 2026.')
    expect(screen.getByLabelText('Date for all')).toHaveProperty('value', '2026-12-18')
  })

  it('says nothing about the day when the line is on the day at the top', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 date:12-18{Enter}')

    expect(useUndoStore.getState().message).toBeUndefined()
  })

  it('saves nothing for an unreadable piece, and says which', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 date:2026-02-30{Enter}')

    expect(screen.getByRole('status').textContent).toContain('Nothing saved. Type a real day')
    expect(addTransaction).not.toHaveBeenCalled()
  })
})

const examples = () => screen.queryByRole('list', { name: 'Example lines' })

describe('the example lines', () => {
  it('show four lines while the batch is empty and nothing is typed', () => {
    render(<TransactionsPage />)

    expect(within(examples()!).getAllByRole('listitem')).toHaveLength(4)
  })

  it('go away once something is typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '2')

    expect(examples()).toBeNull()
  })

  it('stay away once the batch has a line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(examples()).toBeNull()
  })
})
