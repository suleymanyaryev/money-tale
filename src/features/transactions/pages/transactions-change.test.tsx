import {
  type Row,
  button,
  category,
  change,
  changed,
  exchange,
  field,
  focused,
  form,
  hasFocus,
  held,
  list,
  listed,
  messageText,
  open,
  prefix,
  rightPane,
  row,
  selected,
  selection,
  setUpPage,
  stored,
  summary,
  tearDownPage,
} from './search-page-setup'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { offered, pick } from '@/shared/ui/test-pick'

beforeEach(setUpPage)
afterEach(tearDownPage)

const refusal = (id: string, reason: string) => ({ id, reason })

/** Everything the list has is selected, and the keyboard is in the form. */
async function openChange(typed = '', path?: string) {
  const { user } = await open(path)
  await user.keyboard(`${prefix}a`)
  await user.keyboard(`${prefix}e`)
  if (typed) {
    await user.keyboard(typed)
  }
  return user
}

const dateError = () => within(selection()).queryByText('not a date, such as 2026-12-18')

/** In the suggestions of the change form. */
const suggested = () =>
  within(within(selection()).getByRole('listbox', { name: 'Suggestions' }))
    .getAllByRole('option')
    .map(({ textContent }) => textContent)

const choose = async (user: Awaited<ReturnType<typeof openChange>>, name: string) => {
  await pick(user, within(selection()).getByRole('combobox', { name: 'Field' }), name)
  await user.keyboard('{Tab}')
}

const lastChange = () => stored.changeMany.mock.lastCall

const undoIt = () => act(() => useUndoStore.getState().message!.action!())

describe('changing the selection', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a'),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
    ]
    stored.changeMany.mockReset()
    stored.changeMany.mockImplementation((ids: string[], change: object) => {
      const before = stored.rows
      stored.rows = before.map((one) => (ids.includes(one.id) ? { ...one, ...change } : one))
      changed.tell()
      const after = before.filter(({ id }) => ids.includes(id))
      return Promise.resolve({
        refusals: [],
        changed: after.map(({ id, transferId }) => ({
          before,
          after: { row: { id, transfer_id: transferId } },
        })),
      })
    })
    stored.undoChangeMany.mockReset()
    stored.undoChangeMany.mockImplementation((rows: { before: Row[] }[]) => {
      stored.rows = rows[0]!.before
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has prefix e, the suggestions and Enter, and goes back to the list', async () => {
    const user = await openChange('fo')
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Enter}')
    expect(category().value).toBe('Food')
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(stored.changeMany).toHaveBeenCalledExactlyOnceWith(['a', 'b', 'c'], {
      categoryId: 'food',
    })
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
    expect(category().value).toBe('')
  })

  it('has one undo, which brings the selection back too', async () => {
    const user = await openChange('fo{Enter}', '/?category=taxi')
    await user.click(button('Change 3'))
    expect(listed()).toEqual([])
    expect(rightPane()).toEqual(['Add'])
    expect(hasFocus(list())).toBe(true)
    const { message } = useUndoStore.getState()
    expect(message?.text).toBe('Category changed on 3 transactions.')
    stored.unread = true
    await act(() => message!.action!())
    stored.unread = false
    act(() => changed.tell())
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('does not bring the selection back to another list', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    const { message } = useUndoStore.getState()
    await user.keyboard('[[]')
    await act(() => message!.action!())
    expect(stored.undoChangeMany).toHaveBeenCalled()
    expect(useSelection.getState().ids).toEqual([])
  })

  it('says why an undo was refused, and leaves the selection', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    stored.undoChangeMany.mockRejectedValue(new IntegrityError('Some have changed since.'))
    await act(() => useUndoStore.getState().message!.action!())
    expect(useUndoStore.getState().message?.text).toBe('Not undone. Some have changed since.')
    expect(selected()).toBeUndefined()
  })

  it('says so when all of them have the category already', async () => {
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
    await openChange('taxi{Enter}{Enter}')
    expect(useUndoStore.getState().message).toMatchObject({
      text: 'They have this category already.',
      action: undefined,
    })
  })

  it('offers only what can be given, and refuses a name that is not there', async () => {
    const user = await openChange('{ArrowDown}')
    expect(suggested()).toEqual(['Taxi', 'Commission', 'Food'])
    await user.keyboard('zoo{Enter}')
    expect(within(selection()).getByText('no category')).toBeTruthy()
    expect(button('Change 3')).toHaveProperty('disabled', true)
    expect(stored.changeMany).not.toHaveBeenCalled()
  })

  it('gives a new event to Enter when no name is highlighted, and says what it made', async () => {
    stored.changeMany.mockResolvedValue({
      refusals: [],
      changed: [{ after: { row: { id: 'a', transfer_id: null } } }],
    })
    const user = await openChange()
    await choose(user, 'Event')
    await user.keyboard('Eid{Enter}')

    expect(stored.changeMany).toHaveBeenCalledWith(['a', 'b', 'c'], {
      eventId: 'new:event:eid',
      newNames: [{ list: 'event', name: 'Eid', id: 'new:event:eid' }],
    })
    expect(useUndoStore.getState().message?.text).toBe(
      'Event changed on 1 transaction. New event Eid',
    )
  })

  it('leaves the keys to an input method that is composing a name', async () => {
    await openChange('fo')
    fireEvent.keyDown(category(), { key: 'Enter', isComposing: true })
    expect(category().value).toBe('fo')
    expect(suggested()).toEqual(['Food'])
  })

  it('goes back to the list with Esc, which closes the suggestions first', async () => {
    const user = await openChange('fo{Escape}')
    expect(within(selection()).queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('goes back to the list with one Esc when no suggestion shows, and keeps the text', async () => {
    const user = await openChange('zzz')
    expect(within(selection()).queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
    expect(within(selection()).getByText('no category')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
    expect(category().value).toBe('zzz')
  })

  it('has one line per reason when some refuse, and one button deselects those', async () => {
    const transfer = 'A transfer has no category to change.'
    const debt = 'A debt transaction stays in Debt.'
    stored.rows = [...exchange(), ...stored.rows]
    stored.changeMany.mockResolvedValueOnce({
      refusals: [
        refusal('out', transfer),
        refusal('into', transfer),
        refusal('fee', transfer),
        refusal('a', debt),
      ],
      changed: [],
    })
    const user = await openChange('fo{Enter}{Enter}', '/?from=2026-11')
    expect(useUndoStore.getState().message).toBeUndefined()
    const alert = within(screen.getByRole('alert'))
    expect(alert.getByText('Nothing changed: 2 of 4 cannot take this.')).toBeTruthy()
    expect(alert.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      `1 × ${transfer}`,
      `1 × ${debt}`,
    ])
    await user.click(button('Deselect those'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Enter}')
    expect(stored.changeMany).toHaveBeenLastCalledWith(['b', 'c'], { categoryId: 'food' })
  })

  it('deselects those that refused with prefix g, which does nothing before', async () => {
    stored.changeMany.mockResolvedValueOnce({ refusals: [refusal('a', 'No.')], changed: [] })
    const user = await openChange(`${prefix}g`)
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('fo{Enter}{Enter}')
    await user.keyboard(`${prefix}g`)
    expect(selected()).toEqual(['b', 'c'])
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('goes back to the list when all of them refuse and are deselected', async () => {
    stored.changeMany.mockResolvedValue({
      refusals: ['a', 'b', 'c'].map((id) => refusal(id, 'No.')),
      changed: [],
    })
    const user = await openChange('fo{Enter}{Enter}')
    await user.click(button('Deselect those'))
    expect(selected()).toBeUndefined()
    expect(useList.getState().paneOpen).toBe(false)
    expect(focused()).toBe('transaction-a')
  })

  it('closes the advanced search that covers it, with prefix e from the list', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    // The key belongs to the list and the selection, so the form does nothing with it.
    await user.keyboard(`${prefix}e`)
    expect(form()).toBeTruthy()
    await user.keyboard(`${prefix}1`)
    await user.keyboard(`${prefix}e`)
    expect(form()).toBeNull()
    expect(hasFocus(category())).toBe(true)
  })

  it('has prefix e only while something is selected', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}e`)
    expect(rightPane()).toEqual(['Add'])
  })

  it('offers every field that many can take', async () => {
    const user = await openChange()
    const names = await offered(user, within(selection()).getByRole('combobox', { name: 'Field' }))
    expect(names).toEqual([
      'Category',
      'Wallet',
      'Item',
      'Date',
      'Event',
      'Shop',
      'Period',
      'Note',
      'To finish',
      'Add a tag',
      'Remove a tag',
      'Add a person',
      'Remove a person',
    ])
  })

  it('goes back to the list with Esc only when the list of fields is closed', async () => {
    const user = await openChange()
    const field = within(selection()).getByRole('combobox', { name: 'Field' })
    field.focus()
    await user.keyboard('{ArrowDown}')
    await screen.findByRole('listbox', { name: 'Field' })
    await user.keyboard('{Escape}')
    expect(hasFocus(field)).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
  })

  it('has the suggestions of the chosen field, without what is archived', async () => {
    const user = await openChange('foo')
    await choose(user, 'Wallet')
    const input = within(selection()).getByRole<HTMLInputElement>('textbox', { name: 'Wallet' })
    expect(hasFocus(input)).toBe(true)
    expect(input.value).toBe('')
    await user.keyboard('{ArrowDown}')
    expect(suggested()).toEqual(['Cash', 'Dollars'])
    await user.keyboard('do{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { walletId: 'usd' }])
    expect(messageText()).toBe('Wallet changed on 3 transactions.')
  })

  it('adds a tag, and removes one', async () => {
    const user = await openChange()
    await choose(user, 'Add a tag')
    await user.keyboard('ho{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { addTagId: 'home-ag' }])
    expect(messageText()).toBe('Tag added to 3 transactions.')
    await user.keyboard(`${prefix}e`)
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
    await choose(user, 'Remove a tag')
    await user.keyboard('ho{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { removeTagId: 'home-ag' }])
    expect(messageText()).toBe('None of them has this tag.')
  })

  it('takes a period, and says what is wrong with one only when it is entered', async () => {
    const user = await openChange()
    await choose(user, 'Period')
    await user.keyboard('2026-1')
    expect(within(selection()).queryByText(/not a month/)).toBeNull()
    await user.keyboard('{Enter}')
    expect(within(selection()).getByText(/not a month/)).toBeTruthy()
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('0{Enter}')
    expect(lastChange()?.[1]).toEqual({ periodStart: '2026-10', periodEnd: '2026-10' })
  })

  it('gives a new note, and empties the note with a button of its own', async () => {
    const user = await openChange()
    await choose(user, 'Note')
    expect(button('Change 3')).toHaveProperty('disabled', true)
    await user.keyboard('for guests{Enter}')
    expect(lastChange()?.[1]).toEqual({ note: 'for guests' })
    await user.click(button('Empty the note'))
    expect(lastChange()?.[1]).toEqual({ note: '' })
    expect(messageText()).toBe('Note emptied on 3 transactions.')
  })

  it('empties the field with prefix h, where it can be empty', async () => {
    const user = await openChange()
    await user.keyboard(`${prefix}h`)
    expect(stored.changeMany).not.toHaveBeenCalled()
    await choose(user, 'Note')
    await user.keyboard(`${prefix}h`)
    expect(lastChange()?.[1]).toEqual({ note: '' })
  })

  it('closes an open list or calendar with the prefix, shows the keys, and then runs one', async () => {
    const user = await openChange()
    await choose(user, 'Note')
    within(selection()).getByRole('combobox', { name: 'Field' }).focus()
    await user.keyboard('{ArrowDown}')
    await screen.findByRole('listbox', { name: 'Field' })
    await user.keyboard(prefix)
    expect(screen.queryByRole('listbox', { name: 'Field' })).toBeNull()
    expect(within(button('Empty the note')).getByText('H')).toBeTruthy()
    await user.keyboard('h')
    expect(lastChange()?.[1]).toEqual({ note: '' })

    await user.keyboard(`${prefix}e`)
    await choose(user, 'Date')
    await user.keyboard('{ArrowDown}')
    await screen.findByRole('dialog', { name: 'Calendar' })
    await user.keyboard(prefix)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(within(button('Clear selection')).getByText('Z')).toBeTruthy()
    await user.keyboard('z')
    expect(selected()).toBeUndefined()
  })

  it('gives a date and the mark', async () => {
    const user = await openChange()
    await choose(user, 'Date')
    fireEvent.change(within(selection()).getByLabelText('Date'), {
      target: { value: '2026-12-03' },
    })
    await user.click(button('Change 3'))
    expect(lastChange()?.[1]).toEqual({ date: '2026-12-03' })
    await choose(user, 'To finish')
    expect(button('Change 3')).toHaveProperty('disabled', true)
    await pick(user, within(selection()).getByRole('combobox', { name: 'To finish' }), 'No')
    await user.click(button('Change 3'))
    expect(lastChange()?.[1]).toEqual({ toFinish: false })
  })

  it('says that a text is no date only when it is entered or left', async () => {
    const user = await openChange()
    await choose(user, 'Date')
    await user.keyboard('2026-12-32')
    expect(dateError()).toBeNull()
    await user.keyboard('{Enter}')
    expect(dateError()).toBeTruthy()
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('{Backspace}')
    expect(dateError()).toBeNull()
    await user.keyboard('{Tab}')
    expect(dateError()).toBeTruthy()
    await user.keyboard('{Shift>}{Tab}{/Shift}2026-12-03{Enter}')
    expect(lastChange()?.[1]).toEqual({ date: '2026-12-03' })
  })

  it('takes the date from the calendar, where Esc only closes it', async () => {
    const user = await openChange()
    await choose(user, 'Date')
    await user.keyboard('2026-12-18{ArrowDown}')
    const calendar = await screen.findByRole('dialog', { name: 'Calendar' })
    const day = (name: RegExp) => within(calendar).getByRole('button', { name })
    await waitFor(() => expect(hasFocus(day(/^18 Dec/))).toBe(true))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    const input = within(selection()).getByLabelText('Date')
    expect(hasFocus(input)).toBe(true)

    await user.keyboard('{ArrowDown}')
    await screen.findByRole('dialog', { name: 'Calendar' })
    await user.click(screen.getByRole('button', { name: /^3 Dec 2026/ }))
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { date: '2026-12-03' }])
  })

  it('keeps the keyboard in the list when all rows go to another day together', async () => {
    stored.rows = stored.rows.map((one) => ({ ...one, date: '2026-12-16' }))
    const user = await openChange()
    await choose(user, 'Date')
    fireEvent.change(within(selection()).getByLabelText('Date'), {
      target: { value: '2026-12-03' },
    })
    await user.click(button('Change 3'))
    expect(focused()).toBe('transaction-a')
    await act(() => useUndoStore.getState().message!.action!())
    expect(focused()).toBe('transaction-a')
  })

  it('counts a transfer once in the message', async () => {
    stored.rows = [...exchange(), ...stored.rows]
    const user = await openChange('', '/?from=2026-11')
    await choose(user, 'Note')
    await user.keyboard('new{Enter}')
    expect(messageText()).toBe('Note changed on 4 transactions.')
  })

  it('is in the palette', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard('{Meta>}k{/Meta}selected change{Enter}')
    await waitFor(() => expect(hasFocus(category())).toBe(true))
  })
})

describe('the selection that an undo brings back', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a', { categoryId: 'food' }),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
    ]
    stored.deleteMany.mockResolvedValue({ transactions: [], transfers: [] })
    stored.changeMany.mockReset()
    stored.changeMany.mockImplementation(() => {
      const written = stored.rows.filter(({ categoryId }) => categoryId === 'taxi')
      stored.rows = stored.rows.map((one) => ({ ...one, categoryId: 'food' }))
      changed.tell()
      return Promise.resolve({
        refusals: [],
        changed: written.map(({ id }) => ({ after: { row: { id, transfer_id: null } } })),
      })
    })
    stored.undoChangeMany.mockReset()
    stored.undoChangeMany.mockImplementation((written: { after: { row: { id: string } } }[]) => {
      const ids = new Set(written.map(({ after }) => after.row.id))
      stored.rows = stored.rows.map((one) =>
        ids.has(one.id) ? { ...one, categoryId: 'taxi' } : one,
      )
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has no row that has left the list since, so prefix x deletes only what shows', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    change('a', { date: '2026-10-01' })
    await undoIt()
    expect(summary().count).toBe('2 selected')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['b', 'c'])
  })

  it('does not take such a row when it comes back later', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    change('a', { date: '2026-10-01' })
    await undoIt()
    change('a', { date: '2026-12-18' })
    expect(selected()).toEqual(['b', 'c'])
  })

  it('has nothing while none of its rows is listed, and then prefix x deletes nothing', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    act(() => {
      stored.rows = stored.rows.map((one) => ({ ...one, date: '2026-10-01' }))
      changed.tell()
    })
    await undoIt()
    expect(useSelection.getState().ids).toEqual([])
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
  })

  it('gives way to what is selected before its rows are back', async () => {
    const user = await openChange('fo{Enter}{Enter}', '/?category=taxi&category=food')
    await user.keyboard('{Escape}')
    const { rows } = stored
    act(() => {
      stored.rows = rows.filter(({ id }) => id === 'a')
      changed.tell()
    })
    await undoIt()
    await user.keyboard('{Escape}')
    act(() => {
      stored.rows = rows
      changed.tell()
    })
    expect(selected()).toBeUndefined()
  })
})

it('a change that is still running is not run over by a delete', async () => {
  stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
  const first = held<object>()
  stored.changeMany.mockReset()
  stored.changeMany.mockReturnValue(first.promise)
  const user = await openChange('fo{Enter}{Enter}')
  await user.keyboard(`${prefix}x`)
  await user.click(button('Delete'))
  expect(stored.deleteMany).not.toHaveBeenCalled()
  await first.answer({
    refusals: [],
    changed: [{ after: { row: { id: 'a', transfer_id: null } } }],
  })
  expect(messageText()).toBe('Category changed on 1 transaction.')
})

describe('two categories of the same name in the change form', () => {
  const other = { name: 'Other', parent_id: null, icon: 'car', color: 'blue', archived: 0 }
  beforeEach(() => {
    stored.moreCategories = [
      { ...other, id: 'other-out', kind: 'expense' },
      { ...other, id: 'other-in', kind: 'income' },
    ]
    stored.rows = [row('a', '2026-12-18', 'ride a')]
    stored.changeMany.mockReset()
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
  })

  it('are both offered, and the picked one is given', async () => {
    const user = await openChange('other')
    expect(suggested()).toEqual(['Other (expense)', 'Other (income)'])
    await user.keyboard('{ArrowDown}{Enter}')
    expect(category().value).toBe('Other (income)')
    await user.keyboard('{Enter}')
    expect(lastChange()).toEqual([['a'], { categoryId: 'other-in' }])
  })

  it('are picked with the mouse', async () => {
    const user = await openChange('other')
    await user.click(within(selection()).getByRole('option', { name: 'Other (income)' }))
    await user.click(button('Change 1'))
    expect(lastChange()).toEqual([['a'], { categoryId: 'other-in' }])
  })

  it('are not given by the bare name, which is refused with both', async () => {
    const user = await openChange('other{Escape}')
    const reason = 'Other (expense) or Other (income)'
    expect(within(selection()).getByText(reason)).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(stored.changeMany).not.toHaveBeenCalled()
  })

  it('leave nothing of the picked one when the text is changed', async () => {
    const user = await openChange('other{ArrowDown}{Enter}')
    await user.keyboard('x{Escape}')
    expect(button('Change 1')).toHaveProperty('disabled', true)
  })
})
