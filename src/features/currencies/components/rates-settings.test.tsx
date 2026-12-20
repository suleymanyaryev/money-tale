import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RatesSettings } from './rates-settings'

// The live queries and the tables need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  rates: [] as { id: string; currency: string; rate: number; startDate: string }[],
  used: [] as { currency: string }[],
}))
const ratesQuery = vi.hoisted(() => ({}))

vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: unknown) => (query === ratesQuery ? stored.rates : stored.used),
}))
vi.mock('@/db/rates', () => ({ ratesQuery, saveRate: vi.fn() }))
vi.mock('@/db/wallets', () => ({ usedCurrenciesQuery: {} }))
vi.mock('../hooks/use-main-currency', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-20' }))

beforeEach(() => {
  stored.rates = []
  stored.used = []
})
afterEach(cleanup)

describe('the rates in Settings', () => {
  it('moves the focus to the rate field of a currency opened with its button', () => {
    render(<RatesSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'EUR' }))
    expect(screen.getByLabelText('TMT for 1 EUR').matches(':focus')).toBe(true)
  })

  it('does not take the focus for cards that are open when the page loads', () => {
    stored.used = [{ currency: 'USD' }]
    render(<RatesSettings />)
    expect(screen.getByLabelText('TMT for 1 USD')).toBeTruthy()
    expect(screen.getByLabelText('TMT for 1 USD').matches(':focus')).toBe(false)
  })
})
