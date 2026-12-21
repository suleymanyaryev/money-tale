import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useToday } from '@/shared/date/use-today'
import { undoLatest, useUndoStore } from '@/shared/undo/undo-store'
import { useAddPaneSettings } from './hooks/use-add-pane-settings'
import { shiftMonth } from './logic/months'
import { useList } from './stores/list'
import { stepDate } from './utils/add-pane-settings'
import { addEmptyRow, clearBatch } from './utils/batch-actions'
import { deleteWithUndo } from './utils/delete-transaction'
import { enterDetails } from './utils/details-selection'
import { openAdd } from './utils/open-add'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useTransactionsCommands() {
  const navigate = useNavigate()
  const today = useToday()
  const remembered = useAddPaneSettings()
  const dateMonth = (remembered?.date ?? today).slice(0, 7)
  const chosenId = useList((state) => state.chosen)
  const canUndo = useUndoStore((state) => state.message?.undo !== undefined)
  const commands = useMemo<Command[]>(() => {
    // Offered only for what can happen, so the palette never offers what cannot.
    const goToList = () => void navigate({ to: '/' })
    const stepMonth = (by: number) => {
      goToList()
      useList.setState(({ month = dateMonth }) => ({ month: shiftMonth(month, by) }))
    }
    return [
      {
        id: 'add-transactions',
        title: 'Add transactions',
        shortcut: 'prefix n',
        shortcutPage: '/',
        run: () => {
          void navigate({ to: '/' })
          openAdd()
        },
      },
      {
        id: 'empty-row',
        title: 'Add pane: empty row',
        shortcut: 'alt+r',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => {
          void navigate({ to: '/' })
          addEmptyRow()
        },
      },
      {
        id: 'clear-batch',
        title: 'Add pane: clear the batch',
        shortcut: 'alt+c',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: clearBatch,
      },
      {
        id: 'date-back',
        title: 'Add pane: date a day back',
        shortcut: 'alt+[',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => void stepDate(-1, today),
      },
      {
        id: 'date-forward',
        title: 'Add pane: date a day forward',
        shortcut: 'alt+]',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => void stepDate(1, today),
      },
      { id: 'previous-month', title: 'List: previous month', run: () => stepMonth(-1) },
      { id: 'next-month', title: 'List: next month', run: () => stepMonth(1) },
      ...(chosenId
        ? [
            {
              id: 'open-details',
              title: 'Transaction: open the details',
              run: () => {
                goToList()
                enterDetails(chosenId)
              },
            },
            {
              id: 'delete-transaction',
              title: 'Transaction: delete',
              run: () => void deleteWithUndo(chosenId),
            },
          ]
        : []),
      ...(canUndo ? [{ id: 'undo', title: 'Undo', run: () => void undoLatest() }] : []),
    ]
  }, [dateMonth, canUndo, chosenId, navigate, today])
  useCommands(commands)
}
