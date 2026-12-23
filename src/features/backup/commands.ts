import { useCommands, type Command } from '@/shared/commands/commands'
import { backUpNow } from './utils/back-up-now'
import { chooseBackup } from './utils/choose-backup'

const commands: Command[] = [
  { id: 'back-up-now', title: 'Back up now', run: () => void backUpNow() },
  { id: 'restore-backup', title: 'Restore a backup', run: chooseBackup },
]

/** Mounted by the app shell, so the palette lists the command on every page. */
export function useBackupCommands() {
  useCommands(commands)
}
