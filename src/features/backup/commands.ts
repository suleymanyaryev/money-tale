import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { backUpNow } from './utils/back-up-now'
import { chooseBackup } from './utils/choose-backup'

/** Mounted by the app shell, so the palette lists the command on every page. */
export function useBackupCommands() {
  // The message that offers a backup has a command of its own, with the same title.
  const offered = useUndoStore((state) => state.message?.action === backUpNow)
  const commands = useMemo<Command[]>(
    () => [
      { id: 'back-up-now', title: 'Back up now', usable: !offered, run: () => void backUpNow() },
      { id: 'restore-backup', title: 'Restore a backup', run: chooseBackup },
    ],
    [offered],
  )
  useCommands(commands)
}
