import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { MainCurrencySettings } from './main-currency-settings'

// The live queries and the data settings table need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  main: 'TMT',
  rates: [] as unknown[],
  transactions: [] as unknown[],
}))
const transactionsExistQuery = vi.hoisted(() => ({}))
const mainQuery = vi.hoisted(() => ({}))
const setMainCurrency = vi.hoisted(() => vi.fn<(code: string) => Promise<void>>())

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => {
    if (query === mainQuery) {
      return [{ value: stored.main }]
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
})
afterEach(cleanup)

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

  it('is locked, with the reason, while rates are saved', () => {
    stored.rates = [{}]
    render(<MainCurrencySettings />)
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /EUR/ }).disabled).toBe(true)
    expect(screen.getByText(/Locked while rates are saved/)).toBeTruthy()
  })

  it('is locked, with the reason, once a transaction exists', () => {
    stored.transactions = [{}]
    render(<MainCurrencySettings />)
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /EUR/ }).disabled).toBe(true)
    expect(screen.getByText(/Locked because transactions are saved/)).toBeTruthy()
  })

  it('says why a save was refused', async () => {
    setMainCurrency.mockRejectedValueOnce(new IntegrityError('Not while transactions exist.'))
    render(<MainCurrencySettings />)
    fireEvent.click(screen.getByRole('radio', { name: /EUR/ }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Not while transactions exist.')
  })

  it('can be changed while no rates are saved', () => {
    render(<MainCurrencySettings />)
    expect(screen.getByRole<HTMLInputElement>('radio', { name: /EUR/ }).disabled).toBe(false)
    expect(screen.queryByText(/Locked while/)).toBeNull()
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
