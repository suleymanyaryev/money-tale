import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { DateButton } from './date-button'
import { asPhone } from './test-phone'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Controlled() {
  const [date, setDate] = useState('2026-12-24')
  return <DateButton id="date" label="Date for all" value={date} onChange={setDate} />
}

const button = () => screen.getByRole('button', { name: /^Date for all/ })
const calendar = () => screen.queryByRole('dialog', { name: 'Calendar' })
// happy-dom does not match `:focus` on every control, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const focused = () => document.activeElement
const onDay = (name: string) =>
  waitFor(() => expect(focused()?.getAttribute('aria-label')).toBe(name))

it('says the date, opens the calendar on its day, and takes a clicked day', async () => {
  const user = userEvent.setup()
  render(<Controlled />)
  expect(button().textContent).toBe('Thu 24 Dec')
  expect(screen.queryByRole('textbox')).toBeNull()

  await user.click(button())
  await onDay('24 Dec 2026')
  await user.click(within(calendar()!).getByRole('button', { name: '9 Dec 2026' }))

  expect(calendar()).toBeNull()
  expect(button().textContent).toBe('Wed 9 Dec')
  expect(focused()).toBe(button())
})

it('closes on the next click, and with Esc, with no change', async () => {
  const user = userEvent.setup()
  render(<Controlled />)
  await user.click(button())
  await onDay('24 Dec 2026')
  await user.click(button())
  expect(calendar()).toBeNull()
  expect(focused()).toBe(button())

  await user.keyboard('{Enter}')
  await onDay('24 Dec 2026')
  await user.keyboard('{ArrowRight}{Escape}')
  expect(calendar()).toBeNull()
  expect(focused()).toBe(button())
  expect(button().textContent).toBe('Thu 24 Dec')
})

it('has the open calendar and its keyboard follow a date that is changed from outside', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  const { rerender } = render(<DateButton label="Date" value="2026-12-24" onChange={onChange} />)
  await user.click(screen.getByRole('button', { name: /^Date/ }))
  await onDay('24 Dec 2026')
  rerender(<DateButton label="Date" value="2027-01-02" onChange={onChange} />)
  await onDay('2 Jan 2027')
  expect(within(calendar()!).getByRole('status').textContent).toBe('January 2027')
  await user.keyboard('{ArrowRight}{Enter}')
  expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-01-03')
  expect(focused()).toBe(screen.getByRole('button', { name: /^Date/ }))
})

it('is the date input of the browser on a phone', () => {
  asPhone()
  render(<Controlled />)
  const input = screen.getByLabelText<HTMLInputElement>('Date for all')
  expect(input.type).toBe('date')
  fireEvent.change(input, { target: { value: '2026-11-30' } })
  expect(input.value).toBe('2026-11-30')
})
