import { useEffect } from 'react'
import { create } from 'zustand'
import { isTyping, matchesShortcut, type Shortcut } from './shortcut'

export interface Command {
  id: string
  title: string
  shortcut?: Shortcut
  /** The path of the only page where the shortcut works. The palette and Settings list it everywhere. */
  shortcutPage?: string
  run: () => void
}

interface CommandState {
  groups: ReadonlyMap<symbol, Command[]>
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
}

export const useCommandStore = create<CommandState>((set) => ({
  groups: new Map(),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
}))

export const allCommands = (groups: CommandState['groups']) => [...groups.values()].flat()

/**
 * Offers commands in the palette and turns on their shortcuts while the component is mounted.
 * Pass a list that keeps its identity between renders (a constant or useMemo).
 */
export function useCommands(commands: Command[]) {
  useEffect(() => {
    const id = Symbol('commands')
    const change = (edit: (groups: Map<symbol, Command[]>) => void) =>
      useCommandStore.setState(({ groups }) => {
        const next = new Map(groups)
        edit(next)
        return { groups: next }
      })
    change((groups) => groups.set(id, commands))
    return () => change((groups) => groups.delete(id))
  }, [commands])
}

function handleShortcut(event: KeyboardEvent, page: string) {
  if (event.defaultPrevented || event.isComposing || event.repeat) {
    return
  }
  const { groups, paletteOpen, setPaletteOpen } = useCommandStore.getState()

  if (matchesShortcut(event, 'mod+k')) {
    event.preventDefault()
    setPaletteOpen(!paletteOpen)
    return
  }
  if (paletteOpen) {
    return
  }

  const command = allCommands(groups).findLast(
    ({ shortcut, shortcutPage }) =>
      shortcut !== undefined &&
      (shortcutPage === undefined || shortcutPage === page) &&
      matchesShortcut(event, shortcut) &&
      (shortcut.startsWith('mod+') || !isTyping(event.target)),
  )
  if (!command) {
    return
  }
  event.preventDefault()
  command.run()
}

/** `page` is the path of the page that is open. */
export function useShortcutListener(page: string) {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => handleShortcut(event, page)
    globalThis.addEventListener('keydown', listen)
    return () => globalThis.removeEventListener('keydown', listen)
  }, [page])
}
