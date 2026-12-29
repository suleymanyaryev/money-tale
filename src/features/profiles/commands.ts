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

export function useProfilesCommands() {
  useCommands(exitCommands)
}

/** For a screen of an open profile that stands in place of the app shell, which listens itself. */
export function useExitKey() {
  useProfilesCommands()
  useShortcutListener()
}

interface ProfileChoiceHandlers {
  onNew: () => void
  onRename: () => void
  onDelete: () => void
}

/** For the profile choice, which stands outside the app shell. */
export function useProfileChoiceCommands({ onNew, onRename, onDelete }: ProfileChoiceHandlers) {
  // A new list on a render is fine here: registering it renders only the pills.
  useCommands([
    { id: 'new-profile', title: 'New profile', shortcut: 'prefix n', run: onNew },
    { id: 'rename-profile', title: 'Rename profile', shortcut: 'prefix e', run: onRename },
    { id: 'delete-profile', title: 'Delete profile', shortcut: 'prefix x', run: onDelete },
  ])
}
