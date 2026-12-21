import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useList } from './stores/list'
import { useTransactionsCommands } from './commands'

const remembered = vi.hoisted(() => ({
  value: undefined as { date: string | undefined } | undefined,
}))
const stepDate = vi.hoisted(() => vi.fn())
const deleteWithUndo = vi.hoisted(() => vi.fn())
const enterDetails = vi.hoisted(() => vi.fn())
vi.mock('./hooks/use-add-pane-settings', () => ({ useAddPaneSettings: () => remembered.value }))
vi.mock('./utils/add-pane-settings', () => ({ stepDate }))
vi.mock('./utils/delete-transaction', () => ({ deleteWithUndo }))
vi.mock('./utils/details-selection', () => ({ enterDetails }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

beforeEach(() => {
  remembered.value = { date: '2026-12-31' }
  stepDate.mockReset()
  deleteWithUndo.mockReset()
  enterDetails.mockReset()
  useList.setState({ month: undefined, chosen: undefined })
  useUndoStore.setState({ message: undefined })
})
afterEach(cleanup)

function command(title: string) {
  renderHook(() => useTransactionsCommands())
  return allCommands(useCommandStore.getState().groups).find((found) => found.title === title)!
}

const titles = () => allCommands(useCommandStore.getState().groups).map(({ title }) => title)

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
    expect(deleteWithUndo).toHaveBeenCalledWith('a')
    command('Transaction: open the details').run()
    expect(enterDetails).toHaveBeenCalledWith('a')
  })

  it('offer Undo while a message with an Undo button is on screen, and run it', async () => {
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Undo')
    cleanup()

    const undo = vi.fn(async () => {})
    useUndoStore.setState({ message: { text: 'Transaction deleted.', undo } })
    command('Undo').run()
    await vi.waitFor(() => expect(undo).toHaveBeenCalled())
  })
})
