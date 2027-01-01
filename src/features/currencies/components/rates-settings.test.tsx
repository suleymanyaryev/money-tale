import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { useCurrenciesCommands } from '../commands'
import { CurrenciesSettings } from './currencies-settings'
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
const route = vi.hoisted(() => ({ pathname: '/settings' }))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/wallets', () => ({ usedCurrenciesQuery: {} }))
vi.mock('@/db/data-settings', () => ({ setMainCurrency: vi.fn() }))
vi.mock('@/db/transaction-queries', () => ({ transactionsExistQuery: {} }))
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

function WithKeys() {
  useCurrenciesCommands()
  useShortcutListener('/settings')
  // The key looks for the rates in the group.
  return <CurrenciesSettings />
}
const prefix = '{Control>}b{/Control}'
const rate = (currency: string) => ({
  id: currency,
  currency,
  rate: 19.5,
  startDate: '2026-11-01',
})
const open = () => screen.getAllByRole('group').map((group) => group.hasAttribute('open'))

describe('the keys of the rates', () => {
  beforeEach(() => {
    route.pathname = '/settings'
    stored.rates = [rate('USD'), rate('EUR')]
  })

  it('prefix e changes the rate of the first card, and only its button shows the key', async () => {
    const user = userEvent.setup()
    render(<WithKeys />)
    await user.keyboard('{Control>}b{/Control}')
    const buttons = screen.getAllByRole('button', { name: 'Change rate' })
    expect(buttons.map(({ textContent }) => textContent.trim())).toEqual([
      'Change rate E',
      'Change rate',
    ])
    await user.keyboard('e')
    expect(screen.getByLabelText('TMT for 1 USD').matches(':focus')).toBe(true)
    expect(screen.queryByLabelText('TMT for 1 EUR')).toBeNull()

    // Its form is open, so there is nothing left for the key to do.
    await user.keyboard(`${prefix}e`)
    expect(screen.queryByLabelText('TMT for 1 EUR')).toBeNull()
  })

  it('prefix h shows the rates of every card, and hides them again', async () => {
    const user = userEvent.setup()
    render(<WithKeys />)
    await user.keyboard(`${prefix}h`)
    expect(open()).toEqual([true, true])
    await user.keyboard(`${prefix}h`)
    expect(open()).toEqual([false, false])
  })

  it('are listed with no rate too', () => {
    stored.rates = []
    render(<WithKeys />)
    const listed = allCommands(useCommandStore.getState().groups)
    expect(listed.map(({ shortcut, usable }) => [shortcut, usable])).toEqual([
      ['prefix h', false],
      ['prefix e', false],
    ])
  })
})
