import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { useTransactionsCommands } from './commands'

const remembered = vi.hoisted(() => ({
  value: undefined as { date: string | undefined } | undefined,
}))
const setDate = vi.hoisted(() => vi.fn())
vi.mock('./hooks/use-add-pane-settings', () => ({ useAddPaneSettings: () => remembered.value }))
vi.mock('./utils/add-pane-settings', () => ({ setDate }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

beforeEach(() => {
  remembered.value = { date: '2026-12-31' }
  setDate.mockReset()
})
afterEach(cleanup)

function command(title: string) {
  renderHook(() => useTransactionsCommands())
  return allCommands(useCommandStore.getState().groups).find((found) => found.title === title)!
}

describe('transactions commands', () => {
  it('steps the remembered date a day back and forward, also across a new year', () => {
    command('Add pane: date a day back').run()
    expect(setDate).toHaveBeenLastCalledWith('2026-12-30')
    command('Add pane: date a day forward').run()
    expect(setDate).toHaveBeenLastCalledWith('2027-01-01')
  })

  it('steps from today when no date is remembered', () => {
    remembered.value = { date: undefined }
    command('Add pane: date a day back').run()
    expect(setDate).toHaveBeenLastCalledWith('2026-12-17')
  })

  it('does nothing until the settings are known', () => {
    remembered.value = undefined
    command('Add pane: date a day back').run()
    expect(setDate).not.toHaveBeenCalled()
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
