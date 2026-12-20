import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { WalletPane } from './wallet-pane'

afterEach(cleanup)

const pane = (
  balance: number,
  currency: 'TMT' | 'USD',
  onSave = vi.fn().mockResolvedValue(null),
) => <WalletPane wallet={{ name: 'Cash', currency, balance }} mainCurrency="TMT" onSave={onSave} />

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

describe('a wallet changed in another tab while its pane is open', () => {
  it('shows the new balance and currency in fields that were not edited', () => {
    const { rerender } = render(pane(10_000, 'TMT'))
    rerender(pane(25_000, 'USD'))
    expect(field('Opening balance').value).toBe('250.00')
    expect(field('Currency').value).toBe('USD')
  })

  it('saves the new balance when only the name was edited', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    const user = userEvent.setup()
    const { rerender } = render(pane(10_000, 'TMT', onSave))
    rerender(pane(25_000, 'TMT', onSave))

    await user.type(field('Name'), 's')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({ name: 'Cashs', currency: 'TMT', openingBalance: 25_000 })
  })

  it('keeps the text being typed', async () => {
    const user = userEvent.setup()
    const { rerender } = render(pane(10_000, 'TMT'))
    await user.clear(field('Opening balance'))
    await user.type(field('Opening balance'), '12,5')
    await user.selectOptions(field('Currency'), 'EUR')

    rerender(pane(25_000, 'USD'))
    expect(field('Opening balance').value).toBe('12,5')
    expect(field('Currency').value).toBe('EUR')
  })

  it('shows the stored values after a save', async () => {
    const user = userEvent.setup()
    const { rerender } = render(pane(10_000, 'TMT'))
    await user.clear(field('Opening balance'))
    await user.type(field('Opening balance'), '12,5')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    rerender(pane(1250, 'TMT'))
    await waitFor(() => expect(field('Opening balance').value).toBe('12.50'))
  })
})
