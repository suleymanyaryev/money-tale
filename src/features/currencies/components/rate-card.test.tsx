import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { RateCard } from './rate-card'

afterEach(cleanup)

const card = (
  today: string,
  rates = [
    { id: 'a', startDate: '2026-11-01', rate: 19.5 },
    { id: 'b', startDate: '2026-12-21', rate: 19.8 },
  ],
  onSave = vi.fn(),
) => (
  <RateCard
    currency="USD"
    mainCurrency="TMT"
    rates={rates}
    today={today}
    onDelete={vi.fn()}
    onSave={onSave}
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

describe('RateCard start date', () => {
  it('takes the day from the calendar, and refuses a text that is not a date', async () => {
    const user = userEvent.setup()
    render(card('2026-12-20'))
    await user.click(screen.getByRole('button', { name: 'Change rate' }))
    await user.type(screen.getByLabelText(/for 1 USD/), '19.9')
    const start = screen.getByLabelText<HTMLInputElement>('Starts on')
    await user.clear(start)
    await user.type(start, '2026-12-32{Enter}')
    expect(await screen.findByText('not a date, such as 2026-12-18')).toBeTruthy()

    await user.clear(start)
    await user.type(start, '2026-12-20{ArrowDown}')
    await user.click(await screen.findByRole('button', { name: /24 Dec 2026/ }))
    expect(start.value).toBe('2026-12-24')
  })
})

describe('RateCard cancelling', () => {
  it('starts fresh when Change rate is pressed again, with today and no text or errors', async () => {
    render(card('2026-12-20'))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    fireEvent.change(screen.getByLabelText('Starts on'), { target: { value: '2027-01-01' } })
    fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: 'abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('not a number, such as 19.5')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    expect(screen.getByLabelText<HTMLInputElement>('TMT for 1 USD').value).toBe('')
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2026-12-20')
    expect(screen.queryByText('not a number, such as 19.5')).toBeNull()
  })
})

describe('RateCard focus', () => {
  it('moves the focus to the rate field when Change rate is pressed', () => {
    render(card('2026-12-20'))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    expect(screen.getByLabelText('TMT for 1 USD').matches(':focus')).toBe(true)
  })

  it('does not take the focus when it is open on load because it has no rate today', () => {
    render(card('2026-12-20', []))
    expect(screen.getByLabelText('TMT for 1 USD')).toBeTruthy()
    expect(screen.getByLabelText('TMT for 1 USD').matches(':focus')).toBe(false)
  })
})

describe('RateCard saving', () => {
  it('saves the typed rate with its start date and closes the fields', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    render(card('2026-12-20', undefined, onSave))
    fireEvent.click(screen.getByRole('button', { name: 'Change rate' }))
    fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: '19,9' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({ currency: 'USD', rate: 19.9, startDate: '2026-12-20' }),
    )
    await waitFor(() => expect(screen.queryByLabelText('TMT for 1 USD')).toBeNull())
  })

  it('empties a form that stays open, because the saved rate starts later', async () => {
    const onSave = vi.fn().mockResolvedValue(null)
    const later = [{ id: 'a', startDate: '2026-12-25', rate: 19.8 }]
    render(card('2026-12-20', later, onSave))
    fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: '19.9' } })
    fireEvent.change(screen.getByLabelText('Starts on'), { target: { value: '2027-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(onSave).toHaveBeenCalled())
    await waitFor(() =>
      expect(screen.getByLabelText<HTMLInputElement>('TMT for 1 USD').value).toBe(''),
    )
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2026-12-20')
  })

  it('shows a refused rate at its field, linked to it, and drops it when the user types', async () => {
    render(card('2026-12-20', []))
    fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    const reason = await screen.findByText('a rate must be above zero')
    const input = screen.getByLabelText('TMT for 1 USD')
    expect(input.getAttribute('aria-describedby')).toBe(reason.id)

    fireEvent.change(input, { target: { value: '1' } })
    expect(screen.queryByText('a rate must be above zero')).toBeNull()
  })

  it('says a failed save failed, keeps the text and saves on the next try', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onSave = vi.fn().mockRejectedValueOnce(new Error('disk full')).mockResolvedValue(null)
    render(card('2026-12-20', [], onSave))
    fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: '19.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The rate could not be saved. Try again.')
    expect(screen.getByLabelText<HTMLInputElement>('TMT for 1 USD').value).toBe('19.5')

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(onSave).toHaveBeenCalledTimes(2)
  })
})

const saveRefused = async () => {
  const onSave = vi
    .fn()
    .mockRejectedValue(new IntegrityError('The main currency has no rate of its own.'))
  const view = render(card('2026-12-20', [], onSave))
  fireEvent.change(screen.getByLabelText('TMT for 1 USD'), { target: { value: '19.5' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('alert')
  return { ...view, onSave }
}

describe('RateCard when a save is refused', () => {
  it('gives the reason of the database, above Save', async () => {
    await saveRefused()
    const reason = screen.getByRole('alert')
    expect(reason.textContent).toBe('The main currency has no rate of its own.')
    const after = reason.compareDocumentPosition(screen.getByRole('button', { name: 'Save' }))
    expect(after).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('dims Save and takes no second press until the save ends', async () => {
    const saving = Promise.withResolvers<void>()
    const onSave = vi.fn().mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(card('2026-12-20', [], onSave))
    await user.type(screen.getByLabelText('TMT for 1 USD'), '19.5')
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })

    await user.click(save)
    expect(save.getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(save.disabled).toBe(false)
    await user.click(save)
    await user.type(screen.getByLabelText('TMT for 1 USD'), '{Enter}')
    expect(onSave).toHaveBeenCalledTimes(1)

    saving.resolve()
    await waitFor(() => expect(save.getAttribute('aria-disabled')).toBeNull())
  })

  it.each([
    ['rate', 'TMT for 1 USD', '19.6'],
    ['date', 'Starts on', '2027-01-01'],
  ])('clears the reason above Save when the %s changes', async (_, label, value) => {
    await saveRefused()
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('clears the reason above Save when a day is picked in the calendar', async () => {
    const user = userEvent.setup()
    await saveRefused()
    await user.type(screen.getByLabelText('Starts on'), '{ArrowDown}')
    await user.click(await screen.findByRole('button', { name: /24 Dec 2026/ }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the reason when today moves on', async () => {
    const { rerender, onSave } = await saveRefused()
    rerender(card('2026-12-21', [], onSave))
    expect(screen.getByLabelText<HTMLInputElement>('Starts on').value).toBe('2026-12-21')
    expect(screen.getByRole('alert').textContent).toBe('The main currency has no rate of its own.')
  })
})
