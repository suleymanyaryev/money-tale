import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore, usableCommands } from '@/shared/commands/commands'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useGrid } from './stores/grid'
import { useList } from './stores/list'
import { useTransactionsCommands } from './commands'

const remembered = vi.hoisted(() => ({
  value: undefined as { date: string | undefined } | undefined,
}))
const stepDate = vi.hoisted(() => vi.fn())
const deleteChosen = vi.hoisted(() => vi.fn())
const deleteSelectedRow = vi.hoisted(() => vi.fn())
const enterDetails = vi.hoisted(() => vi.fn())
vi.mock('./hooks/use-add-pane-settings', () => ({ useAddPaneSettings: () => remembered.value }))
vi.mock('./utils/add-pane-settings', () => ({ stepDate }))
vi.mock('./utils/delete-transaction', () => ({ deleteChosen }))
vi.mock('./utils/grid-selection', () => ({ deleteSelectedRow }))
vi.mock('./utils/details-selection', () => ({ enterDetails }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

beforeEach(() => {
  remembered.value = { date: '2026-12-31' }
  stepDate.mockReset()
  deleteChosen.mockReset()
  deleteSelectedRow.mockReset()
  enterDetails.mockReset()
  useList.setState({ month: undefined, chosen: undefined })
  useGrid.setState({ selected: undefined })
  usePaneStore.setState({ activeNumber: 1 })
})
afterEach(cleanup)

function command(title: string) {
  renderHook(() => useTransactionsCommands())
  return usableCommands(useCommandStore.getState().groups).find((found) => found.title === title)!
}

const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

describe('transactions commands', () => {
  it('steps the date a day back and forward from the stored one', () => {
    command('Add pane: date a day back').run()
    expect(stepDate).toHaveBeenLastCalledWith(-1, '2026-12-18')
    command('Add pane: date a day forward').run()
    expect(stepDate).toHaveBeenLastCalledWith(1, '2026-12-18')
  })

  it('works on the Transactions page, also in the quick line, with Alt+[ and Alt+]', () => {
    const back = command('Add pane: date a day back')
    expect(back).toMatchObject({ shortcut: 'alt+[', shortcutPage: '/', worksWhileTyping: true })
    expect(shortcutLabel('alt+]')).toContain(']')
  })
})

describe('the batch commands', () => {
  it('has Alt+C to clear the batch and Alt+R for an empty row, working in the quick line', () => {
    expect(command('Add pane: clear the batch')).toMatchObject({
      shortcut: 'alt+c',
      shortcutPage: '/',
      worksWhileTyping: true,
    })
    expect(command('Add pane: empty row')).toMatchObject({
      shortcut: 'alt+r',
      shortcutPage: '/',
      worksWhileTyping: true,
    })
  })
})

describe('the list commands', () => {
  it('step the month of the list from the add pane’s month, or from the month it browsed to', () => {
    command('List: previous month').run()
    expect(useList.getState().month).toBe('2026-11')
    useList.setState({ month: '2026-05' })
    command('List: next month').run()
    expect(useList.getState().month).toBe('2026-06')
  })

  it('are offered for the chosen transaction only, which they delete or open', () => {
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Transaction: delete')
    cleanup()

    useList.setState({ chosen: 'a' })
    command('Transaction: delete').run()
    expect(deleteChosen).toHaveBeenCalledWith('a')
    command('Transaction: open the details').run()
    expect(enterDetails).toHaveBeenCalledWith('a')
  })
})

const deleting = () =>
  usableCommands(useCommandStore.getState().groups).filter(
    ({ shortcut }) => shortcut === 'prefix d',
  )

describe('prefix d', () => {
  it('deletes the chosen transaction while the list or the details is active', () => {
    useList.setState({ chosen: 'a' })
    for (const pane of [1, 2]) {
      usePaneStore.setState({ activeNumber: pane })
      renderHook(() => useTransactionsCommands())
      expect(deleting().map(({ title }) => title)).toEqual(['Transaction: delete'])
      cleanup()
    }
  })

  it('deletes the selected row while the batch grid is active', () => {
    useGrid.setState({ selected: { rowId: 't1', col: 0 } })
    usePaneStore.setState({ activeNumber: 2 })
    renderHook(() => useTransactionsCommands())
    const [found] = deleting()
    expect(found?.title).toBe('Batch: delete the row')
    found!.run()
    expect(deleteSelectedRow).toHaveBeenCalled()
  })

  it('is not there in the quick line, or with nothing to delete', () => {
    usePaneStore.setState({ activeNumber: 3 })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
    cleanup()

    usePaneStore.setState({ activeNumber: 2 })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
  })

  it('is always listed for Settings, for both what it deletes', () => {
    usePaneStore.setState({ activeNumber: 3 })
    renderHook(() => useTransactionsCommands())
    const listed = allCommands(useCommandStore.getState().groups)
      .filter(({ shortcut }) => shortcut === 'prefix d')
      .map(({ title }) => title)
    expect(listed).toEqual(['Transaction: delete', 'Batch: delete the row'])
  })
})
