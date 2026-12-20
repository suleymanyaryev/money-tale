import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RateCard } from './rate-card'

afterEach(cleanup)

const card = (today: string) => (
  <RateCard
    currency="USD"
    mainCurrency="TMT"
    rates={[
      { id: 'a', startDate: '2026-11-01', rate: 19.5 },
      { id: 'b', startDate: '2026-12-21', rate: 19.8 },
    ]}
    today={today}
    onDelete={vi.fn()}
    onSave={vi.fn()}
  />
)

describe('RateCard when the day changes', () => {
  it('takes over the rate that starts on the new day', () => {
    const { rerender } = render(card('2026-12-20'))
    expect(screen.getByText('1 USD = 19.5 TMT')).toBeTruthy()
    expect(screen.getByText(/Changes to 19.8/)).toBeTruthy()

    rerender(card('2026-12-21'))
    expect(screen.getByText('1 USD = 19.8 TMT')).toBeTruthy()
    expect(screen.queryByText(/Changes to/)).toBeNull()
  })

  it('starts a new rate today, also when the day changed since the card was shown', () => {
    const { rerender } = render(card('2026-12-20'))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2026-12-20')

    rerender(card('2026-12-21'))
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2026-12-21')
  })

  it('keeps a start date the user typed', () => {
    const { rerender } = render(card('2026-12-20'))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    fireEvent.change(screen.getByLabelText('Starts on'), { target: { value: '2027-01-01' } })

    rerender(card('2026-12-21'))
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2027-01-01')
  })
})
