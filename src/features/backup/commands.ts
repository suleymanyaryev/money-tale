import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { backUpNow } from './utils/back-up-now'
import { chooseBackup } from './utils/choose-backup'

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useBackupCommands() {
  const inSettings = useRouterState({ select: (state) => state.location.pathname === '/settings' })
  // The message that offers a backup has a command of its own, with the same title but no key.
  const offered = useUndoStore((state) => state.message?.action === backUpNow)
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'back-up-now',
        title: 'Back up now',
        shortcut: 'prefix k',
        group: 'Settings',
        shortcutPage: '/settings',
        usable: !offered || inSettings,
        run: () => void backUpNow(),
      },
      {
        id: 'restore-backup',
        title: 'Restore a backup',
        shortcut: 'prefix r',
        group: 'Settings',
        shortcutPage: '/settings',
        run: chooseBackup,
      },
    ],
    [offered, inSettings],
  )
  useCommands(commands)
}
