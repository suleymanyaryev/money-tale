import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { useUndoStore } from '@/shared/undo/undo-store'
import { MainCurrencySettings } from './main-currency-settings'

// The live queries and the data settings table need the real database, which cannot start under test.
// Undefined is a read that has not answered.
interface Stored {
  main: string | undefined
  rates: unknown[] | undefined
  transactions: unknown[] | undefined
}
const stored = vi.hoisted((): Stored => ({ main: 'TMT', rates: [], transactions: [] }))
const transactionsExistQuery = vi.hoisted(() => ({}))
const mainQuery = vi.hoisted(() => ({}))
const setMainCurrency = vi.hoisted(() => vi.fn<(code: string) => Promise<void>>())

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => {
    if (query === mainQuery) {
      return stored.main === undefined ? undefined : [{ value: stored.main }]
    }
    return query === transactionsExistQuery ? stored.transactions : stored.rates
  },
}))
vi.mock('@/db/data-settings', () => ({ setMainCurrency, mainCurrencyQuery: mainQuery }))
vi.mock('@/db/transaction-queries', () => ({ transactionsExistQuery }))
vi.mock('@/db/rates', () => ({ ratesQuery: {} }))

beforeEach(() => {
  stored.main = 'TMT'
  stored.rates = []
  stored.transactions = []
  setMainCurrency.mockReset().mockResolvedValue()
  useUndoStore.setState({ message: undefined })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const message = () => useUndoStore.getState().message?.text

const checked = (code: string) =>
  screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(code) }).checked

describe('the main currency in Settings', () => {
  it('shows what another tab changed it to after a save of its own is done', async () => {
    const { rerender } = render(<MainCurrencySettings />)
    fireEvent.click(screen.getByRole('radio', { name: /EUR/ }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledWith('EUR'))
    stored.main = 'EUR'
    rerender(<MainCurrencySettings />)
    expect(checked('EUR')).toBe(true)

    stored.main = 'TMT'
    rerender(<MainCurrencySettings />)
    expect(checked('TMT')).toBe(true)
  })

  it('is one row with no choice while rates are saved, and says why behind Locked', () => {
    stored.rates = [{}]
    render(<MainCurrencySettings />)
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByText('TMT · Turkmen manat')).toBeTruthy()
    expect(screen.queryByText(/Delete the rates first/)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Locked' }))
    expect(
      screen.getByText('Every saved rate is counted in TMT. Delete the rates first to change it.'),
    ).toBeTruthy()
  })

  it('is one row with no choice once a transaction exists, and says why behind Locked', () => {
    stored.rates = [{}]
    stored.transactions = [{}]
    render(<MainCurrencySettings />)
    expect(screen.queryByRole('radio')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Locked' }))
    expect(screen.getByText('Saved transactions keep their amounts in TMT.')).toBeTruthy()
  })

  // Else the list of every currency shows for a moment above the rates of a locked one.
  it.each(['main', 'rates', 'transactions'] as const)(
    'shows nothing until the %s is read',
    (late) => {
      stored.transactions = [{}]
      const answers = { ...stored }
      stored[late] = undefined
      const { rerender } = render(<MainCurrencySettings />)
      expect(screen.queryByRole('radio')).toBeNull()
      expect(screen.queryByText('Main currency')).toBeNull()

      Object.assign(stored, answers)
      rerender(<MainCurrencySettings />)
      expect(screen.getByText('TMT · Turkmen manat')).toBeTruthy()
    },
  )

  it.each([
    [new IntegrityError('Not while transactions exist.'), 'Not while transactions exist.'],
    [new Error('disk full'), 'Could not save the main currency.'],
  ])('reports %s in the bottom message and returns to the saved one', async (error, said) => {
    setMainCurrency.mockRejectedValueOnce(error)
    render(<MainCurrencySettings />)
    fireEvent.click(screen.getByRole('radio', { name: /EUR/ }))
    await waitFor(() => expect(message()).toBe(said))
    expect(checked('TMT')).toBe(true)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('can be changed while no rates are saved', () => {
    render(<MainCurrencySettings />)
    expect(screen.getByRole('group', { name: 'Main currency' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /EUR/ }).disabled).toBe(false)
    expect(screen.queryByRole('button', { name: 'Locked' })).toBeNull()
  })

  it('shows the choice while it is being saved', async () => {
    const { promise, resolve: finish } = Promise.withResolvers<void>()
    setMainCurrency.mockReturnValueOnce(promise)
    render(<MainCurrencySettings />)
    fireEvent.click(screen.getByRole('radio', { name: /EUR/ }))
    expect(checked('EUR')).toBe(true)
    finish()
    await waitFor(() => expect(checked('TMT')).toBe(true))
  })
})
