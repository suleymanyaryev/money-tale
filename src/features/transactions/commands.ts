import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { openAdd } from './utils/open-add'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useTransactionCommands() {
  const navigate = useNavigate()
  const commands = useMemo<Command[]>(
    () => [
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
    ],
    [navigate],
  )
  useCommands(commands)
}
