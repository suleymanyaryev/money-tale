import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Entry } from '../logic/entries'
import { checkEntryForm } from '../logic/entry-form'
import { EntryPane } from './entry-pane'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const wife: Entry = { id: 'wife', name: 'Wife', uses: 3, inHeader: 0 }
const wedding: Entry = {
  id: 'wed',
  name: 'Wedding',
  uses: 0,
  inHeader: 0,
  startDate: '2026-11-01',
  endDate: null,
}

const pane = (
  entry: Entry,
  noun: string,
  onSave: (draft: unknown) => Promise<void> = vi.fn().mockResolvedValue(undefined),
) => (
  <EntryPane
    entry={entry}
    entries={[entry]}
    noun={noun}
    latest={[]}
    check={checkEntryForm}
    onSave={onSave}
    onMerge={vi.fn()}
    onDelete={vi.fn()}
  />
)

const nameField = () => screen.getByLabelText<HTMLInputElement>('Name')
const saveButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Save' })

async function saveRefused(refusal: Error, entry = wife, noun = 'person') {
  const user = userEvent.setup()
  render(pane(entry, noun, vi.fn().mockRejectedValue(refusal)))
  await user.type(nameField(), 's{Enter}')
  return user
}

const deleteButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Delete' })

describe('Delete of an entry', () => {
  it('is disabled for a used entry, and described by the reason', () => {
    render(pane(wife, 'person'))

    const reason = screen.getByText('Cannot be deleted while it has transactions.')
    expect(deleteButton().disabled).toBe(true)
    expect(deleteButton().getAttribute('aria-describedby')).toBe(reason.id)
  })

  it('is not disabled for an entry that nothing uses, which has no reason', () => {
    render(pane(wedding, 'event'))

    expect(deleteButton().disabled).toBe(false)
    expect(deleteButton().getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByText(/Cannot be deleted/)).toBeNull()
  })
})

describe('an entry form that is refused', () => {
  it('shows a used name at the name field, and keeps the typed text', async () => {
    await saveRefused(new NameTakenError('Another person already has this name.'))

    const reason = await screen.findByText('Another person already has this name.')
    expect(nameField().getAttribute('aria-describedby')).toBe(reason.id)
    expect(nameField().value).toBe('Wifes')
  })

  it('shows another refusal under the form', async () => {
    await saveRefused(new IntegrityError('The person no longer exists.'))

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'The person no longer exists.',
    )
    expect(nameField().getAttribute('aria-invalid')).toBeNull()
  })

  it.each([
    ['person', wife],
    ['event', wedding],
  ])('says the %s could not be saved when something else fails', async (noun, entry) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await saveRefused(new Error('disk'), entry, noun)

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      `The ${noun} could not be saved. Try again.`,
    )
  })
})

const openCalendarOfStart = () => screen.getAllByRole('button', { name: 'Open calendar' })[0]!

const changes = [
  ['a letter in Name', (user: UserEvent) => user.type(nameField(), 's')],
  ['a typed Start', (user: UserEvent) => user.type(screen.getByLabelText('Start'), '1')],
  [
    'a Start picked in the calendar',
    async (user: UserEvent) => {
      await user.click(openCalendarOfStart())
      await user.click(await screen.findByRole('button', { name: '2 Nov 2026' }))
    },
  ],
] as const

describe.each(changes)('after a refused save of an event, %s', (_, change) => {
  it.each([
    ['under Name', new NameTakenError('Another event already has this name.')],
    ['above Save', new IntegrityError('The event no longer exists.')],
  ])('clears the refusal %s', async (_, refusal) => {
    const user = await saveRefused(refusal, wedding, 'event')
    await screen.findByRole('alert')

    await change(user)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('a save that is still running', () => {
  it('dims Save and takes no second press until it ends', async () => {
    const saving = Promise.withResolvers<void>()
    const onSave = vi.fn().mockReturnValue(saving.promise)
    const user = userEvent.setup()
    render(pane(wife, 'person', onSave))
    await user.type(nameField(), 's')

    await user.click(saveButton())
    expect(saveButton().getAttribute('aria-disabled')).toBe('true')
    // Not `disabled`, which drops the keyboard in a real browser.
    expect(saveButton().disabled).toBe(false)
    await user.click(saveButton())
    await user.type(nameField(), '{Enter}')
    expect(onSave).toHaveBeenCalledTimes(1)

    saving.resolve()
    await waitFor(() => expect(saveButton().getAttribute('aria-disabled')).toBeNull())
  })
})
