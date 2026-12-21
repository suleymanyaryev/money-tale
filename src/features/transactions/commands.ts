import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useToday } from '@/shared/date/use-today'
import { useAddPaneSettings } from './hooks/use-add-pane-settings'
import { shiftDay } from './logic/days'
import { setDate } from './utils/add-pane-settings'
import { addEmptyRow, clearBatch } from './utils/batch-actions'
import { openAdd } from './utils/open-add'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useTransactionsCommands() {
  const navigate = useNavigate()
  const today = useToday()
  const remembered = useAddPaneSettings()
  const date = remembered && (remembered.date ?? today)
  const commands = useMemo<Command[]>(() => {
    const step = (days: number) => date && void setDate(shiftDay(date, days))
    return [
      {
        id: 'add-transactions',
        title: 'Add transactions',
        shortcut: 'n',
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
        run: () => step(-1),
      },
      {
        id: 'date-forward',
        title: 'Add pane: date a day forward',
        shortcut: 'alt+]',
        shortcutPage: '/',
        worksWhileTyping: true,
        run: () => step(1),
      },
    ]
  }, [date, navigate])
  useCommands(commands)
}
