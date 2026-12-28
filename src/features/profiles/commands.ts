import { useCommands, useShortcutListener, type Command } from '@/shared/commands/commands'
import { exitProfile } from './utils/exit-profile'

export const exitShortcut = 'prefix shift+q'

const exitCommands: Command[] = [
  {
    id: 'exit-profile',
    title: 'Exit profile',
    shortcut: exitShortcut,
    group: 'Navigation',
    run: exitProfile,
  },
]

export function useExitCommand() {
  useCommands(exitCommands)
}

/** For a screen of an open profile that stands in place of the app shell, which listens itself. */
export function useExitKey() {
  useExitCommand()
  useShortcutListener()
}
