import { useCommands, type Command } from '@/shared/commands/commands'
import { backUpNow } from './utils/back-up-now'

const commands: Command[] = [
  { id: 'back-up-now', title: 'Back up now', run: () => void backUpNow() },
]

/** Mounted by the app shell, so the palette lists the command on every page. */
export function useBackupCommands() {
  useCommands(commands)
}
