import { useEffect } from 'react'
import { create } from 'zustand'
import { isPrefix, isTyping, matchesShortcut, type Shortcut } from './shortcut'

export interface Command {
  id: string
  title: string
  shortcut?: Shortcut
  /** The path of the only page where the shortcut works. The palette and Settings list it everywhere. */
  shortcutPage?: string
  /** Lets an Alt shortcut work inside a text field. Prefix and Cmd shortcuts always do. */
  worksWhileTyping?: boolean
  run: () => void
}

interface CommandState {
  groups: ReadonlyMap<symbol, Command[]>
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
  /** True between the prefix and the key after it. */
  armed: boolean
}

export const useCommandStore = create<CommandState>((set) => ({
  groups: new Map(),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  armed: false,
}))

export const allCommands = (groups: CommandState['groups']) => [...groups.values()].flat()

/** The commands whose prefix key works on the open page. */
export const prefixCommands = (groups: CommandState['groups'], openPath: string) =>
  allCommands(groups).filter(
    ({ shortcut, shortcutPage }) =>
      shortcut?.startsWith('prefix ') && (shortcutPage === undefined || shortcutPage === openPath),
  )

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

/** Runs in the capture phase, so while armed no key reaches a pane or types a letter. */
function handlePrefix(event: KeyboardEvent, openPath: string) {
  const { groups, paletteOpen, setPaletteOpen, armed } = useCommandStore.getState()
  if (!armed) {
    if (!paletteOpen && !event.repeat && !event.isComposing && isPrefix(event)) {
      event.preventDefault()
      event.stopPropagation()
      useCommandStore.setState({ armed: true })
    }
    return
  }
  event.preventDefault()
  event.stopPropagation()
  if (event.repeat || /^(Shift|Control|Alt|Meta)$/.test(event.key)) {
    return
  }
  useCommandStore.setState({ armed: false })
  if (matchesShortcut(event, 'mod+k')) {
    setPaletteOpen(true)
    return
  }
  const { key, code, metaKey, altKey, shiftKey } = event
  // Ctrl may still be held from the prefix.
  const second = { key, code, metaKey, altKey, shiftKey, ctrlKey: false }
  const found = prefixCommands(groups, openPath).filter(({ shortcut }) =>
    matchesShortcut(second, shortcut!.slice('prefix '.length)),
  )
  // "prefix tab" also matches Shift+Tab, so the key that names Shift goes first.
  const command = found.findLast(({ shortcut }) => shortcut!.includes('shift+')) ?? found.at(-1)
  command?.run()
}

function handleShortcut(event: KeyboardEvent, openPath: string) {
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
    ({ shortcut, shortcutPage, worksWhileTyping }) =>
      shortcut !== undefined &&
      !shortcut.startsWith('prefix ') &&
      (shortcutPage === undefined || shortcutPage === openPath) &&
      matchesShortcut(event, shortcut) &&
      (shortcut.startsWith('mod+') || worksWhileTyping || !isTyping(event.target)),
  )
  if (!command) {
    return
  }
  event.preventDefault()
  command.run()
}

export function useShortcutListener(openPath: string) {
  useEffect(() => {
    const listenFirst = (event: KeyboardEvent) => handlePrefix(event, openPath)
    const listen = (event: KeyboardEvent) => handleShortcut(event, openPath)
    const disarm = () => useCommandStore.setState({ armed: false })
    globalThis.addEventListener('keydown', listenFirst, { capture: true })
    globalThis.addEventListener('keydown', listen)
    globalThis.addEventListener('blur', disarm)
    return () => {
      globalThis.removeEventListener('keydown', listenFirst, { capture: true })
      globalThis.removeEventListener('keydown', listen)
      globalThis.removeEventListener('blur', disarm)
    }
  }, [openPath])
}
