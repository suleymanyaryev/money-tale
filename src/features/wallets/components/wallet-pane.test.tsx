import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { WalletPane } from './wallet-pane'
import { pick, shownIn } from '@/shared/ui/test-pick'

afterEach(cleanup)

const pane = (
  openingBalance: number,
  currency: 'TMT' | 'USD',
  onSave = vi.fn().mockResolvedValue(null),
) => (
  <WalletPane
    wallet={{ name: 'Cash', currency, openingBalance, balance: 7700 }}
    mainCurrency="TMT"
    onSave={onSave}
  />
)

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

describe('a wallet changed in another tab while its pane is open', () => {
  it('shows the new opening balance and currency in fields that were not edited', () => {
    const { rerender } = render(pane(10_000, 'TMT'))
    rerender(pane(25_000, 'USD'))
    expect(field('Opening balance').value).toBe('250.00')
    expect(shownIn(field('Currency'))).toBe('USD, US dollar')
  })

  it('saves the new opening balance when only the name was edited', async () => {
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
    await pick(user, field('Currency'), /^EUR/)

    rerender(pane(25_000, 'USD'))
    expect(field('Opening balance').value).toBe('12,5')
    expect(shownIn(field('Currency'))).toBe('EUR, Euro')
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

describe('a wallet form that is refused', () => {
  it('shows the reason at its field, linked to it, and drops it when the user types', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    const user = userEvent.setup()
    render(pane(0, 'TMT', onSave))
    await user.clear(field('Opening balance'))
    await user.type(field('Opening balance'), '1.840')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const reason = screen.getByText('Use at most 2 decimals.')
    expect(field('Opening balance').getAttribute('aria-describedby')).toBe(reason.id)
    expect(field('Opening balance').getAttribute('aria-invalid')).toBe('true')
    expect(onSave).not.toHaveBeenCalled()

    await user.type(field('Name'), 's')
    expect(screen.queryByText('Use at most 2 decimals.')).toBeNull()
  })

  it('shows a used name at the name field', async () => {
    const onSave = vi.fn().mockRejectedValue(new NameTakenError('used'))
    const user = userEvent.setup()
    render(pane(0, 'TMT', onSave))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Another wallet already has this name.')).toBeTruthy()
    expect(field('Name').getAttribute('aria-invalid')).toBe('true')
  })

  it('says why a currency change is refused once the wallet has transactions', async () => {
    const reason = 'The currency cannot change, because the wallet has transactions.'
    const onSave = vi.fn().mockRejectedValue(new IntegrityError(reason))
    const user = userEvent.setup()
    render(pane(0, 'TMT', onSave))
    await pick(user, field('Currency'), /^USD/)
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe(reason)
  })

  it('says a failed save failed and saves on the next try', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onSave = vi.fn().mockRejectedValueOnce(new Error('disk full')).mockResolvedValue(null)
    const user = userEvent.setup()
    render(pane(0, 'TMT', onSave))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The wallet could not be saved. Try again.')

    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(onSave).toHaveBeenCalledTimes(2)
  })
})
