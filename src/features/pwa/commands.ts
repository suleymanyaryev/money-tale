import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { useStorage } from './stores/storage'
import { requestPersistentStorage } from './utils/storage'

/** Mounted by the app shell, so the palette and the dialog of the keys list it on every page. */
export function usePwaCommands() {
  const refused = useStorage((state) => state.persisted === false)
  const commands = useMemo<Command[]>(
    () =>
      isDesktopApp
        ? []
        : [
            {
              id: 'ask-storage',
              title: 'Ask again to protect the data from clearing',
              shortcut: 'prefix a',
              group: 'Settings',
              shortcutPage: '/settings',
              usable: refused,
              run: () => void requestPersistentStorage(),
            },
          ],
    [refused],
  )
  useCommands(commands)
}
