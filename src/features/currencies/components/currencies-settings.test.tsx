import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CurrenciesSettings } from './currencies-settings'

// The live queries need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  main: [{ value: 'TMT' }] as { value: string }[] | undefined,
  used: [{ currency: 'USD' }],
}))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: string) => {
    if (query === 'main') {
      return stored.main
    }
    return query === 'used' ? stored.used : []
  },
}))
vi.mock('@/db/data-settings', () => ({ setMainCurrency: vi.fn(), mainCurrencyQuery: 'main' }))
vi.mock('@/db/transaction-queries', () => ({ transactionsExistQuery: 'transactions' }))
vi.mock('@/db/rates', () => ({ ratesQuery: 'rates', saveRate: vi.fn() }))
vi.mock('@/db/wallets', () => ({ usedCurrenciesQuery: 'used' }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-20' }))

beforeEach(() => {
  stored.main = [{ value: 'TMT' }]
})
afterEach(cleanup)

const about =
  'What one unit of a currency is worth in TMT, from the day the rate starts. Totals use the rate valid today.'

it('is one group that links as #rates, with the main currency above the rates', () => {
  render(<CurrenciesSettings />)
  expect(screen.getAllByRole('heading', { level: 2 }).map((title) => title.textContent)).toEqual([
    'Currencies',
  ])
  expect(screen.getByRole('heading').parentElement?.id).toBe('rates')
  const texts = screen.getByRole('heading').parentElement?.textContent ?? ''
  expect(texts.indexOf('Main currency')).toBeLessThan(texts.indexOf('USD has no rate today'))
  expect(texts.indexOf('USD has no rate today')).toBeLessThan(texts.indexOf('Add a rate for'))
})

it('explains the rates behind the info button of its title', () => {
  render(<CurrenciesSettings />)
  expect(screen.queryByText(about)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'About rates' }))
  expect(screen.getByText(about)).toBeTruthy()
})

it('has no info button until the main currency is known', () => {
  stored.main = undefined
  const { rerender } = render(<CurrenciesSettings />)
  expect(screen.getByRole('heading', { name: 'Currencies' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'About rates' })).toBeNull()

  stored.main = [{ value: 'TMT' }]
  rerender(<CurrenciesSettings />)
  expect(screen.getByRole('button', { name: 'About rates' })).toBeTruthy()
  // The button is beside the title, so its name is no part of it.
  expect(screen.getByRole('heading', { name: 'Currencies' })).toBeTruthy()
})
