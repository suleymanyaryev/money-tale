import {
  type User,
  button,
  change,
  changed,
  chips,
  comeBack,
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
  openForm,
  prefix,
  receipt,
  receiptLine,
  ride,
  rightPane,
  row,
  search,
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
import { pick } from '@/shared/ui/test-pick'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

beforeEach(setUpPage)
afterEach(tearDownPage)

const gone = (...ids: string[]) => {
  stored.rows = stored.rows.filter(({ id }) => !ids.includes(id))
  changed.tell()
  return { transactions: ids.map((id) => ({ row: { id }, receipt: undefined })), transfers: [] }
}

describe('selecting', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a', { amount: -500 }),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c', { toFinish: 1 }),
      row('old', '2026-03-04', 'ride old'),
    ]
  })

  it('toggles the current row with x, in a plain month, and shows the number and the sum', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    expect(selected()).toBeUndefined()
    await user.keyboard('x')
    expect(selected()).toEqual(['a'])
    expect(summary()).toEqual({ count: '1 selected', sum: '−5.00 TMT' })
    await user.keyboard('{ArrowDown}x')
    expect(selected()).toEqual(['a', 'b'])
    expect(summary()).toEqual({ count: '2 selected', sum: '−15.00 TMT' })
    await user.keyboard('x{ArrowUp}x')
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Transaction'])
  })

  it('extends with Shift and an arrow', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-old')
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(selected()).toEqual(['a', 'b', 'c', 'old'])
  })

  it('takes every row of the month with prefix a, from the add pane too', async () => {
    const { user } = await open()
    expect(rightPane()).toEqual(['Add'])
    await user.keyboard(`${prefix}a`)
    expect(selected()).toEqual(['a', 'b', 'c'])
    expect(rightPane()).toEqual(['Selection'])
    expect(focused()).toBe('transaction-a')
  })

  it('takes every match with prefix a, also those not drawn', async () => {
    stored.rows = Array.from({ length: 130 }, (_, at) => {
      const date = new Date(Date.UTC(2026, 11, 18 - at)).toISOString().slice(0, 10)
      return row(`t${at}`, date, 'ride')
    })
    const { user } = await search('ride')
    await user.keyboard(`${prefix}a`)
    expect(summary()).toEqual({ count: '130 selected', sum: '−1,300.00 TMT' })
    expect(selected()).toHaveLength(60)
  })

  it('waits for the answer of a search before it takes them all', async () => {
    const { user } = await open()
    stored.late = true
    await user.keyboard(`${prefix}/old`)
    await user.keyboard(`${prefix}a`)
    expect(selected()).toBeUndefined()
    stored.late = false
    act(() => changed.tell())
    expect(selected()).toEqual(['old'])
  })

  it('works with the checkboxes, and with Cmd or Shift and a click', async () => {
    const { user } = await open()
    await user.keyboard('{Meta>}')
    await user.click(ride('b'))
    await user.keyboard('{/Meta}')
    expect(selected()).toEqual(['b'])
    await user.keyboard('{Shift>}')
    await user.click(ride('c'))
    await user.keyboard('{/Shift}')
    expect(selected()).toEqual(['b', 'c'])
    await user.click(within(list()).getAllByRole('checkbox')[0]!)
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{ArrowUp}x')
    expect(selected()).toEqual(['a', 'c'])
    await user.click(ride('a'))
    expect(selected()).toEqual(['a', 'c'])
  })

  it('takes all listed lines on the row of a receipt, which a click with Cmd does not fold', async () => {
    stored.rows = [
      receiptLine('tea', 1, 'tea'),
      receiptLine('milk', 2, 'milk'),
      receiptLine('green', 3, 'green tea'),
    ]
    const { user } = await search('tea{Enter}')
    await user.keyboard('x')
    expect(summary()).toEqual({ count: '2 selected', sum: '−20.00 TMT' })
    await user.keyboard('{ArrowDown}x')
    const [ofReceipt] = within(list()).getAllByRole<HTMLInputElement>('checkbox')
    expect(ofReceipt!.checked).toBe(false)
    expect(ofReceipt!.indeterminate).toBe(true)
    await user.keyboard('{Meta>}')
    await user.click(receipt())
    await user.keyboard('{/Meta}')
    expect(ofReceipt!.checked).toBe(true)
    expect(listed()).toEqual(['tea', 'green'])
  })

  it('counts a transfer with its fee as one', async () => {
    stored.rows = [...exchange(), row('a', '2026-11-01', '')]
    const { user } = await search('from:2026-11{Enter}')
    await user.keyboard('x')
    expect(selected()).toEqual(['out'])
    expect(summary()).toEqual({ count: '1 selected', sum: '−19.50 TMT' })
    await user.keyboard(`${prefix}a`)
    expect(summary()).toEqual({ count: '2 selected', sum: '−29.50 TMT' })
  })

  it('is cleared with Esc before the search is', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard('xx')
    await user.keyboard('x{Escape}')
    expect(selected()).toBeUndefined()
    expect(chips()).toHaveLength(1)
    await user.keyboard('{Escape}')
    expect(chips()).toEqual([])
  })

  it('is cleared with the button, and the keyboard goes back to the list', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.click(button('Clear selection'))
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Add'])
    expect(focused()).toBe('transaction-a')
  })

  it('is cleared with prefix z, from the list and from the change form', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a${prefix}z`)
    expect(selected()).toBeUndefined()
    await user.keyboard(`${prefix}a${prefix}e${prefix}z`)
    expect(selected()).toBeUndefined()
    expect(focused()).toBe('transaction-a')
  })

  it('has Enter go to the selection and Esc back to the list, which clears nothing', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard('{Enter}')
    expect(hasFocus(selection())).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('goes when the add pane is opened', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}n`)
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Add'])
  })

  it.each([
    ['a filter', (user: ReturnType<typeof userEvent.setup>) => comeBack(user, 'ride')],
    [
      'the wallet',
      (user: ReturnType<typeof userEvent.setup>) =>
        pick(user, screen.getByLabelText('Wallet shown'), /Cash/),
    ],
    ['the month', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('[[]')],
  ])('is cleared when %s changes', async (_name, make) => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await make(user)
    expect(listed()).toContain('a')
    expect(selected()).toBeUndefined()
  })

  it('is left by a row that leaves the list, also when it comes back', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    change('b', { date: '2026-10-01' })
    expect(summary().count).toBe('2 selected')
    change('b', { date: '2026-12-17' })
    expect(selected()).toEqual(['a', 'c'])
  })
})

async function clickWith(user: User, key: 'Shift' | 'Meta' | 'Control', target: HTMLElement) {
  await user.keyboard(`{${key}>}`)
  await user.click(target)
  await user.keyboard(`{/${key}}`)
}

const checkbox = (id: string) =>
  within(list())
    .getAllByRole('checkbox')
    .find((box) => box.getAttribute('aria-labelledby') === `transaction-${id}`)!

describe('Shift and a click', () => {
  beforeEach(() => {
    stored.rows = ['a', 'b', 'c', 'd', 'e'].map((id, at) =>
      row(id, `2026-12-${18 - at}`, `ride ${id}`),
    )
  })

  it('selects from the row that was clicked, both included, down and up', async () => {
    const { user } = await open()
    await user.click(ride('b'))
    await clickWith(user, 'Shift', ride('d'))
    expect(selected()).toEqual(['b', 'c', 'd'])
    expect(focused()).toBe('transaction-d')
    await user.keyboard('{Escape}')
    await clickWith(user, 'Shift', ride('b'))
    expect(selected()).toEqual(['b', 'c', 'd'])
  })

  it('adds to the selection, from the row that was toggled last', async () => {
    const { user } = await open()
    await clickWith(user, 'Meta', ride('a'))
    await clickWith(user, 'Control', ride('c'))
    expect(selected()).toEqual(['a', 'c'])
    await clickWith(user, 'Shift', ride('d'))
    expect(selected()).toEqual(['a', 'c', 'd'])
  })

  it('goes from a checkbox, and to one', async () => {
    const { user } = await open()
    await clickWith(user, 'Meta', ride('a'))
    await user.click(checkbox('c'))
    await clickWith(user, 'Shift', ride('e'))
    expect(selected()).toEqual(['a', 'c', 'd', 'e'])
    await user.keyboard('{Escape}{ArrowUp}{ArrowUp}{ArrowUp}x')
    await clickWith(user, 'Shift', checkbox('d'))
    expect(selected()).toEqual(['b', 'c', 'd'])
  })

  it('goes from the row that the arrows came to', async () => {
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard('{ArrowDown}{ArrowDown}')
    await clickWith(user, 'Shift', ride('d'))
    expect(selected()).toEqual(['c', 'd'])
  })

  it('selects only the clicked row when none was clicked, toggled or current', async () => {
    const { user } = await open()
    await clickWith(user, 'Shift', ride('c'))
    expect(selected()).toEqual(['c'])
  })

  it('goes from the row that took the place of one that an edit took out', async () => {
    const { user } = await open()
    await user.click(ride('b'))
    await user.keyboard('{Enter}')
    change('b', { date: '2026-10-01' })
    await clickWith(user, 'Shift', ride('d'))
    expect(selected()).toEqual(['c', 'd'])
  })

  it('takes whole transfers and the listed lines of a receipt, which it does not fold', async () => {
    stored.rows = [
      row('a', '2026-11-03', 'ride a'),
      receiptLine('tea', 1, 'tea'),
      receiptLine('milk', 2, 'milk'),
      ...exchange().map((part) => ({ ...part, date: '2026-11-01' })),
    ]
    useList.setState({ month: '2026-11' })
    const { user } = await open()
    await user.click(ride('a'))
    await clickWith(user, 'Shift', receipt())
    expect(listed()).toEqual(['a', 'out'])
    expect(summary().count).toBe('3 selected')
    await clickWith(user, 'Shift', within(list()).getByRole('button', { name: /Dollars → Cash/ }))
    expect(useSelection.getState().ids).toEqual(['a', 'tea', 'milk', 'fee', 'into', 'out'])
  })

  it('selects no text of the page', async () => {
    await open()
    expect(fireEvent.mouseDown(ride('a'), { shiftKey: true })).toBe(false)
    expect(fireEvent.mouseDown(ride('a'))).toBe(true)
  })
})

describe('selecting with the advanced search open', () => {
  beforeEach(() => {
    stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
  })

  it.each([
    ['x', 'x', ['a']],
    ['Shift with an arrow', '{Shift>}{ArrowDown}{/Shift}', ['a', 'b']],
    ['prefix a', `${prefix}a`, ['a', 'b']],
  ])('closes the form with %s, and shows the selection', async (_name, keys, ids) => {
    const { user } = await openForm()
    await user.keyboard(`${prefix}1`)
    expect(form()).toBeTruthy()
    await user.keyboard(keys)
    expect(form()).toBeNull()
    expect(selected()).toEqual(ids)
    expect(rightPane()).toEqual(['Selection'])
  })

  it('has the form over the selection, where prefix x deletes nothing', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    expect(rightPane()).toEqual([])
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(rightPane()).toEqual(['Selection'])
    expect(selected()).toEqual(['a', 'b'])
  })

  it('shows the selection with Enter on a row', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{Enter}')
    expect(rightPane()).toEqual(['Selection'])
    await user.keyboard('{Enter}')
    expect(hasFocus(selection())).toBe(true)
  })
})

describe('deleting the selection', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a'),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
      row('d', '2026-12-15', 'ride d'),
    ]
    const before = stored.rows
    stored.deleteMany.mockReset()
    stored.deleteMany.mockImplementation((ids: string[]) => {
      const rows = stored.rows.filter(({ id }) => ids.includes(id))
      stored.rows = stored.rows.filter(({ id }) => !ids.includes(id))
      changed.tell()
      return Promise.resolve({
        transactions: rows.map(({ id, receiptId }) => ({
          row: { id, receipt_id: receiptId },
          receipt: undefined,
        })),
        transfers: [],
      })
    })
    stored.restoreMany.mockReset()
    stored.restoreMany.mockImplementation(() => {
      stored.rows = before
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has prefix x and one undo, and the keyboard goes to the row after them', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['b', 'c'])
    expect(listed()).toEqual(['a', 'd'])
    expect(focused()).toBe('transaction-d')
    expect(selected()).toBeUndefined()
    const { message } = useUndoStore.getState()
    expect(message?.text).toBe('2 transactions deleted.')
    await act(() => message!.action!())
    expect(listed()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('goes to the row before when none is after them', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{ArrowDown}{ArrowDown}{Shift>}{ArrowDown}{/Shift}')
    await user.keyboard(`${prefix}x`)
    expect(focused()).toBe('transaction-b')
  })

  it('has a button, and the list keeps the keyboard when nothing is left', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.click(button('Delete'))
    expect(listed()).toEqual([])
    expect(rightPane()).toEqual(['Add'])
    expect(hasFocus(list())).toBe(true)
  })

  it('groups the digits of their number', async () => {
    stored.rows = Array.from({ length: 1234 }, (_, at) => row(`t${at}`, '2026-12-18', 'ride'))
    const { user } = await open('/?text=ride')
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}x`)
    expect(useUndoStore.getState().message?.text).toBe('1,234 transactions deleted.')
  })

  it('unfolds the receipt of every line that undo brings back', async () => {
    stored.rows = [
      receiptLine('tea', 1, 'tea'),
      receiptLine('milk', 2, 'milk'),
      row('soap', '2026-11-01', '', { receiptId: 'r2', position: 1 }),
    ]
    useList.setState({ month: '2026-11' })
    const before = stored.rows
    stored.restoreMany.mockImplementation(() => {
      stored.rows = before
      changed.tell()
      return Promise.resolve()
    })
    const { user } = await open()
    expect(listed()).toEqual([])
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}x`)
    await act(() => useUndoStore.getState().message!.action!())
    expect(listed()).toEqual(['tea', 'milk', 'soap'])
  })

  it('says that a transfer is deleted when it is the only one', async () => {
    stored.rows = exchange()
    useList.setState({ month: '2026-11' })
    stored.deleteMany.mockResolvedValue({
      transactions: [],
      transfers: [{ rows: [{ id: 'out' }, { id: 'into' }, { id: 'fee' }] }],
    })
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}x`)
    expect(messageText()).toBe('Transfer deleted.')
  })

  it('keeps the selection when the database refuses', async () => {
    stored.deleteMany.mockRejectedValue(new IntegrityError('The transaction no longer exists.'))
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}x`)
    expect(useUndoStore.getState().message?.text).toBe('The transaction no longer exists.')
    expect(selected()).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('a delete that is still running', () => {
  beforeEach(() => {
    stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
    stored.changeMany.mockReset()
  })

  it.each<[string, (user: User) => Promise<void>]>([
    ['prefix x', (user) => user.keyboard(`${prefix}x`)],
    ['the button', (user) => user.click(button('Delete'))],
    ['the palette', (user) => user.keyboard('{Meta>}k{/Meta}transactions: delete{Enter}')],
    [
      'a change',
      async (user) => {
        await user.keyboard(`${prefix}e`)
        await user.keyboard('fo{Enter}{Enter}')
      },
    ],
    [
      'prefix x on one of them',
      async (user) => {
        await user.keyboard('{Escape}')
        await user.keyboard(`${prefix}x`)
      },
    ],
  ])('is not run over by %s, and its undo stays', async (_name, again) => {
    const first = held<object>()
    stored.deleteMany.mockReturnValueOnce(first.promise)
    const refused = new IntegrityError('The transaction no longer exists.')
    stored.deleteMany.mockRejectedValue(refused)
    stored.changeMany.mockRejectedValue(refused)
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}x`)
    await again(user)
    await first.answer(gone('a', 'b'))
    expect(useUndoStore.getState().message).toMatchObject({
      text: '2 transactions deleted.',
      action: expect.any(Function) as unknown,
    })
    expect(stored.deleteMany).toHaveBeenCalledOnce()
    expect(stored.changeMany).not.toHaveBeenCalled()
  })

  it('is not run over by another of the same single transaction', async () => {
    stored.rows = [row('a', '2026-12-18', 'ride a')]
    const first = held<object>()
    stored.deleteMany.mockReturnValueOnce(first.promise)
    stored.deleteMany.mockRejectedValue(new IntegrityError('The transaction no longer exists.'))
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`${prefix}x${prefix}x`)
    await first.answer(gone('a'))
    expect(stored.deleteMany).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().message).toMatchObject({
      text: 'Transaction deleted.',
      action: expect.any(Function) as unknown,
    })
  })

  it('works again after it failed', async () => {
    stored.deleteMany.mockRejectedValueOnce(new IntegrityError('No.'))
    stored.deleteMany.mockImplementation((ids: string[]) => Promise.resolve(gone(...ids)))
    const { user } = await open()
    await user.keyboard(`${prefix}a${prefix}x`)
    expect(messageText()).toBe('No.')
    await user.keyboard(`${prefix}x`)
    expect(messageText()).toBe('2 transactions deleted.')
  })

  it('leaves another list, its selection and its chosen transaction alone', async () => {
    stored.rows = [...stored.rows, row('old', '2026-11-04', 'ride old')]
    const first = held<object>()
    stored.deleteMany.mockReturnValue(first.promise)
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`x${prefix}x`)
    await user.keyboard('[[')
    expect(listed()).toEqual(['old'])
    await user.keyboard('x')
    await first.answer(gone('a'))
    expect(selected()).toEqual(['old'])
    expect(useList.getState().chosen).toBeUndefined()
  })
})
