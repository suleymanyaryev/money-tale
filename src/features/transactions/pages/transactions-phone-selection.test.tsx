import {
  button,
  changed,
  chipTexts,
  hasFocus,
  line,
  list,
  listed,
  open,
  prefix,
  receipt,
  receiptLine,
  ride,
  row,
  selected,
  selection,
  setUpPage,
  shownDetails,
  stored,
  summary,
  tearDownPage,
} from './search-page-setup'
import { act, screen, waitFor, within } from '@testing-library/react'
import { useUndoStore } from '@/shared/undo/undo-store'
import { asPhone } from '@/shared/ui/test-phone'
import { useList } from '../stores/list'
import { afterEach, beforeEach, expect, it } from 'vitest'

beforeEach(() => {
  setUpPage()
  asPhone()
  stored.rows = [
    row('a', '2026-12-18', 'ride a', { amount: -500 }),
    row('b', '2026-12-17', 'ride b'),
    row('c', '2026-12-16', 'ride c'),
  ]
})
afterEach(tearDownPage)

const bar = () => within(list()).getByRole('group', { name: 'Selection' })
const inBar = (name: string) => within(bar()).getByRole<HTMLButtonElement>('button', { name })

const barShows = () => within(list()).queryByRole('group', { name: 'Selection' }) !== null

async function startSelecting() {
  const { user } = await open()
  await user.click(within(list()).getByRole('button', { name: 'Select' }))
  return user
}

it('selects two of a month by touch alone, with their number and sum over the list', async () => {
  const user = await startSelecting()
  expect(selected()).toEqual([])
  expect(bar().textContent).toContain('0 selected')
  expect([inBar('Change').disabled, inBar('Delete').disabled]).toEqual([true, true])
  await user.click(ride('a'))
  await user.click(ride('b'))
  expect(selected()).toEqual(['a', 'b'])
  expect(bar().textContent).toContain('2 selected')
  expect(bar().textContent).toContain('−15.00 TMT')
  expect(shownDetails()).toBeNull()
  expect(listed()).toEqual(['a', 'b', 'c'])
})

it('opens the details with a plain tap while nothing is selected', async () => {
  const { user } = await open()
  await user.click(ride('b'))
  expect(shownDetails()).not.toBeNull()
  expect(selected()).toBeUndefined()
})

it('goes on when the last one is unticked, until it is cleared', async () => {
  const user = await startSelecting()
  await user.click(ride('a'))
  await user.click(ride('a'))
  expect(selected()).toEqual([])
  expect(bar().textContent).toContain('0 selected')
  await user.click(ride('c'))
  await user.click(inBar('Clear selection'))
  expect(selected()).toBeUndefined()
  expect(barShows()).toBe(false)
  await user.click(ride('c'))
  expect(shownDetails()).not.toBeNull()
})

it('has Change open the form over the list, and the way back keeps the selection', async () => {
  const user = await startSelecting()
  await user.click(ride('a'))
  await user.click(ride('b'))
  await user.click(inBar('Change'))
  expect(useList.getState().paneOpen).toBe(true)
  expect(summary()).toEqual({ count: '2 selected', sum: '−15.00 TMT' })
  await user.click(screen.getByRole('button', { name: 'Back to the list' }))
  expect(useList.getState().paneOpen).toBe(false)
  expect(selected()).toEqual(['a', 'b'])
})

it('keeps the form open when some refuse, and shows the list once all are changed', async () => {
  stored.changeMany
    .mockReset()
    .mockResolvedValueOnce({ refusals: [{ id: 'a', reason: 'No.' }], changed: [] })
    .mockResolvedValueOnce({ refusals: [], changed: [] })
  const user = await startSelecting()
  await user.click(ride('a'))
  await user.click(ride('b'))
  await user.click(inBar('Change'))
  await user.selectOptions(within(selection()).getByLabelText('Field'), 'finish')
  await user.selectOptions(within(selection()).getByLabelText('To finish'), 'yes')
  await user.click(button('Change 2'))
  expect(useList.getState().paneOpen).toBe(true)
  await user.click(button('Deselect those'))
  await user.click(button('Change 1'))
  await waitFor(() => expect(useList.getState().paneOpen).toBe(false))
  expect(selected()).toEqual(['b'])
})

it('deletes from the bar and goes, and Undo brings both back', async () => {
  const kept = stored.rows
  stored.deleteMany.mockImplementation((ids: string[]) => {
    stored.rows = stored.rows.filter(({ id }) => !ids.includes(id))
    changed.tell()
    return Promise.resolve({
      transactions: ids.map((id) => ({ row: { id }, receipt: undefined })),
      transfers: [],
    })
  })
  stored.restoreMany.mockImplementation(() => {
    stored.rows = kept
    changed.tell()
    return Promise.resolve()
  })
  const user = await startSelecting()
  await user.click(ride('a'))
  await user.click(ride('b'))
  await user.click(inBar('Delete'))
  await waitFor(() => expect(listed()).toEqual(['c']))
  expect(barShows()).toBe(false)
  expect(useList.getState().paneOpen).toBe(false)
  await user.click(ride('c'))
  expect(useList.getState().paneOpen).toBe(true)
  await act(async () => useUndoStore.getState().message!.action!())
  expect(useList.getState().paneOpen).toBe(false)
  expect(listed()).toEqual(['a', 'b', 'c'])
  expect(selected()).toEqual(['a', 'b'])
  expect(bar().textContent).toContain('2 selected')
})

it('selects among the matches of a search, whose filters are there again after it', async () => {
  const { user } = await open()
  await user.keyboard(`${prefix}/ride`)
  await user.keyboard('{Enter}')
  await user.click(within(list()).getByRole('button', { name: 'Select' }))
  await user.click(ride('b'))
  expect(selected()).toEqual(['b'])
  await user.click(inBar('Clear selection'))
  expect(chipTexts()).toHaveLength(1)
  expect(listed()).toEqual(['a', 'b', 'c'])
})

it('folds a receipt with a tap on its row, and takes its lines with its checkbox', async () => {
  stored.rows = [
    { ...receiptLine('tea', 1, 'tea'), date: '2026-12-17' },
    { ...receiptLine('milk', 2, 'milk'), date: '2026-12-17' },
  ]
  const user = await startSelecting()
  await user.click(receipt())
  expect(listed()).toEqual(['tea', 'milk'])
  expect(selected()).toEqual([])
  await user.click(within(list()).getAllByRole('checkbox')[0]!)
  expect(bar().textContent).toContain('2 selected')
})

it('shows the list with the bar when all are selected from the details', async () => {
  const { user } = await open()
  await user.click(ride('a'))
  await user.keyboard(`${prefix}a`)
  expect(useList.getState().paneOpen).toBe(false)
  expect(bar().textContent).toContain('3 selected')
})

it('gives the search line back when the search is asked for', async () => {
  const user = await startSelecting()
  await user.click(ride('a'))
  await user.keyboard(`${prefix}/`)
  expect(barShows()).toBe(false)
  expect(hasFocus(line())).toBe(true)
})
