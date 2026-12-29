import { useMemo } from 'react'
import { useCommands, type Command } from '@/shared/commands/commands'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { usePwa } from './stores/pwa'
import { useStorage } from './stores/storage'
import { requestPersistentStorage } from './utils/storage'
import { applyUpdate } from './utils/update'

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function usePwaCommands() {
  const refused = useStorage((state) => state.persisted === false)
  const updateWaits = usePwa((state) => state.update !== 'none')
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
            { id: 'update', title: 'Update Money Tale now', usable: updateWaits, run: applyUpdate },
          ],
    [refused, updateWaits],
  )
  useCommands(commands)
}
