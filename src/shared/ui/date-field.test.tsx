import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useCommands, useCommandStore, useShortcutListener } from '@/shared/commands/commands'
import { focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { Panes } from '@/shared/panes/panes'
import { DateField } from './date-field'
import { asPhone } from './test-phone'

const onBack = vi.fn()
const onSave = vi.fn()
const onAlt = vi.fn()
const commands = [{ id: 'alt', title: 'Alt', shortcut: 'alt+r' as const, run: onAlt }]

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 12) })
  useCommandStore.setState({ armed: false })
  onBack.mockReset()
  onSave.mockReset()
  onAlt.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function Form({ start = '', earliest }: { start?: string; earliest?: string }) {
  useShortcutListener('/')
  usePaneCommands()
  useCommands(commands)
  const [value, setValue] = useState(start)
  return (
    <Panes entry={2}>
      <Pane number={1} start={focusFirstControl}>
        <button type="button">Row</button>
      </Pane>
      <Pane number={2} start={focusFirstControl}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSave()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              onBack()
            }
          }}
        >
          <input aria-label="Before" />
          <DateField label="Date" value={value} onChange={setValue} earliest={earliest} />
          <input aria-label="After" />
          <button type="submit">Save</button>
        </form>
      </Pane>
    </Panes>
  )
}

const field = () => screen.getByLabelText<HTMLInputElement>('Date')
const calendar = () => screen.queryByRole('dialog', { name: 'Calendar' })
const month = () => within(calendar()!).getByRole('status').textContent
// happy-dom does not match `:focus` on every control, so the document is asked instead.
// eslint-disable-next-line testing-library/no-node-access
const focused = () => document.activeElement
const focusedDay = () => focused()?.getAttribute('aria-label')
const day = (name: RegExp) => within(calendar()!).getByRole<HTMLButtonElement>('button', { name })

const onDay = (name: string) => waitFor(() => expect(focusedDay()).toMatch(new RegExp(`^${name}`)))

async function open(start?: string, earliest?: string) {
  const user = userEvent.setup()
  render(<Form start={start} earliest={earliest} />)
  field().focus()
  await user.keyboard('{ArrowDown}')
  await waitFor(() => expect(calendar()!.contains(focused())).toBe(true))
  return user
}

it('is a text field with a calendar at the desktop width, and the browser’s below it', () => {
  const { unmount } = render(<Form start="2026-12-18" />)
  expect(field().type).toBe('text')
  expect(field().value).toBe('2026-12-18')
  expect(screen.getByRole('button', { name: 'Open calendar' })).toBeTruthy()
  unmount()

  asPhone()
  render(<Form start="2026-12-18" />)
  expect(field().type).toBe('date')
  expect(field().value).toBe('2026-12-18')
  expect(screen.queryByRole('button', { name: 'Open calendar' })).toBeNull()
})

it.each(['desktop', 'phone'])('says at once why a date was refused, on a %s', (width) => {
  if (width === 'phone') {
    asPhone()
  }
  render(<DateField label="Date" value="" onChange={() => {}} error="type the date" />)
  const reason = screen.getByRole('alert')
  expect(reason.textContent).toBe('type the date')
  expect(field().getAttribute('aria-invalid')).toBe('true')
  expect(field().getAttribute('aria-describedby')).toBe(reason.id)
})

it('stays closed while Tab goes through the form, which has one stop for it', async () => {
  const user = userEvent.setup()
  render(<Form />)
  screen.getByLabelText('Before').focus()
  await user.keyboard('{Tab}')
  expect(focused()).toBe(field())
  expect(calendar()).toBeNull()
  await user.keyboard('{Tab}')
  expect(focused()).toBe(screen.getByLabelText('After'))
  expect(calendar()).toBeNull()
})

it('replaces the date when the keyboard comes in and types', async () => {
  const user = userEvent.setup()
  render(<Form start="2026-12-18" />)
  screen.getByLabelText('Before').focus()
  await user.keyboard('{Tab}2020-01-31')
  expect(field().value).toBe('2020-01-31')
})

it('opens on a click on the button, and closes on the next one', async () => {
  const user = userEvent.setup()
  render(<Form start="2026-12-18" />)
  await user.click(field())
  expect(calendar()).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Open calendar' }))
  await onDay('18 Dec')
  await user.click(screen.getByRole('button', { name: 'Open calendar' }))
  expect(calendar()).toBeNull()
  expect(focused()).toBe(field())
  expect(onSave).not.toHaveBeenCalled()
})

it('opens on the month and the day of the field', async () => {
  await open('2025-03-09')
  expect(month()).toBe('March 2025')
  await onDay('9 Mar 2025')
})

it.each(['', '18.12.2026', '2026-12-32'])('opens on today when the field has %j', async (text) => {
  await open(text)
  expect(month()).toBe('December 2026')
  await onDay('Today, 25 Dec 2026')
})

it('starts the week on Monday', async () => {
  await open('2026-12-18')
  expect(
    within(calendar()!)
      .getAllByRole('columnheader', { hidden: true })
      .map(({ textContent }) => textContent),
  ).toEqual(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'])
  expect(within(calendar()!).getAllByRole('gridcell')[0]!.textContent).toBe('30')
})

it('moves by day, by week and by month with the keys', async () => {
  const user = await open('2026-12-18')
  await onDay('18 Dec')
  await user.keyboard('{ArrowLeft}')
  await onDay('17 Dec')
  await user.keyboard('{ArrowRight}{ArrowRight}')
  await onDay('19 Dec')
  await user.keyboard('{ArrowUp}')
  await onDay('12 Dec')
  await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
  await onDay('2 Jan 2027')
  expect(month()).toBe('January 2027')
  await user.keyboard('{PageUp}')
  await onDay('2 Dec 2026')
  expect(month()).toBe('December 2026')
  await user.keyboard('{PageDown}')
  await onDay('2 Jan 2027')
  expect(field().value).toBe('2026-12-18')
})

it('goes to the month before and after with its arrows, and keeps the keyboard on a day', async () => {
  const user = await open('2026-12-18')
  await user.click(day(/Previous Month/))
  expect(month()).toBe('November 2026')
  await user.click(day(/Next Month/))
  await user.click(day(/Next Month/))
  expect(month()).toBe('January 2027')
  await onDay('1 Jan 2027')
  await user.keyboard('{ArrowDown}')
  await onDay('8 Jan 2027')
})

it('takes the day with Enter, and gives the keyboard back to the field', async () => {
  const user = await open('2026-12-18')
  await onDay('18 Dec')
  await user.keyboard('{ArrowRight}')
  await onDay('19 Dec')
  await user.keyboard('{Enter}')
  expect(calendar()).toBeNull()
  expect(field().value).toBe('2026-12-19')
  expect(focused()).toBe(field())
  expect(onSave).not.toHaveBeenCalled()
})

it('takes a clicked day, also the one it already has', async () => {
  const user = await open('2026-12-18')
  await user.click(day(/^18 Dec/))
  expect(calendar()).toBeNull()
  expect(field().value).toBe('2026-12-18')
  expect(focused()).toBe(field())
})

it('only closes with Esc, and the next Esc belongs to the pane', async () => {
  const user = await open('2026-12-18')
  await user.keyboard('{ArrowRight}{Escape}')
  expect(calendar()).toBeNull()
  expect(field().value).toBe('2026-12-18')
  expect(focused()).toBe(field())
  expect(onBack).not.toHaveBeenCalled()
  await user.keyboard('{Escape}')
  expect(onBack).toHaveBeenCalledTimes(1)
})

it('counts as typing while it is open, so an Alt shortcut of the page does not run', async () => {
  const user = await open('2026-12-18')
  await user.keyboard('{Alt>}r{/Alt}')
  expect(onAlt).not.toHaveBeenCalled()
  screen.getByRole('button', { name: 'Row' }).focus()
  await user.keyboard('{Alt>}r{/Alt}')
  expect(onAlt).toHaveBeenCalledTimes(1)
})

it('closes on a click on another field, which keeps the keyboard', async () => {
  const user = await open('2026-12-18')
  await user.click(screen.getByLabelText('After'))
  await waitFor(() => expect(calendar()).toBeNull())
  expect(field().value).toBe('2026-12-18')
  expect(focused()).toBe(screen.getByLabelText('After'))
})

it.each([
  ['{Tab}', 'After'],
  ['{Shift>}{Tab}{/Shift}', 'Before'],
])('closes with %s, takes nothing and moves on in the pane', async (keys, stop) => {
  const user = await open('2026-12-18')
  await user.keyboard('{ArrowRight}')
  await user.keyboard(keys)
  expect(calendar()).toBeNull()
  expect(field().value).toBe('2026-12-18')
  expect(focused()).toBe(screen.getByLabelText(stop))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(focused()).toBe(screen.getByLabelText(stop))
})

it('closes on the prefix, which arms, and the next key moves the keyboard', async () => {
  const user = await open('2026-12-18')
  await user.keyboard('{ArrowRight}{Control>}b{/Control}')
  expect(calendar()).toBeNull()
  expect(useCommandStore.getState().armed).toBe(true)
  expect(focused()).toBe(field())
  expect(field().value).toBe('2026-12-18')
  await user.keyboard('1')
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(focused()).toBe(screen.getByRole('button', { name: 'Row' }))
})

it('does not offer the days before the earliest one', async () => {
  const user = await open('2026-12-18', '2026-12-17')
  await onDay('18 Dec')
  expect(day(/^16 Dec/).disabled).toBe(true)
  expect(day(/^17 Dec/).disabled).toBe(false)
  await user.keyboard('{ArrowLeft}{ArrowLeft}')
  await onDay('17 Dec')
})

it('opens on the month of the earliest day when the one of the field is before it', async () => {
  await open('', '2027-02-10')
  expect(month()).toBe('February 2027')
  await onDay('10 Feb 2027')
})
