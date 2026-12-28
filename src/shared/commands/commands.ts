import { useEffect } from 'react'
import { create } from 'zustand'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { isPrefix, isTyping, matchesShortcut, prefixKey, type Shortcut } from './shortcut'

export interface Command {
  id: string
  title: string
  shortcut?: Shortcut
  /**
   * The path of the only page where the shortcut works, with the pages under it. The palette and
   * the dialog of the keys list it everywhere.
   */
  shortcutPage?: string
  /**
   * The names of the panes a pane key belongs to: its prefix key works only while one of them is the
   * active pane. Missing for a page key. The palette offers the command from every pane.
   */
  panes?: readonly string[]
  /** The heading over its key in the dialog of the keys. Every command with a key has one. */
  group?: string
  /** Lets an Alt shortcut work inside a text field. Prefix and Cmd shortcuts always do. */
  worksWhileTyping?: boolean
  /**
   * False while the command would do nothing. The dialog of the keys still lists its shortcut, so
   * every key can be looked up there; the palette and the key leave it out.
   */
  usable?: boolean
  run: () => void
}

interface CommandState {
  groups: ReadonlyMap<symbol, Command[]>
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
  /** Here, so that a page can open the dialog of the keys, which the app shell mounts. */
  shortcutsOpen: boolean
  setShortcutsOpen: (open: boolean) => void
  /** True between the prefix and the key after it. */
  armed: boolean
  /** How many open dialogs and menus stop the shortcuts. See useHoldShortcuts. */
  holds: number
}

export const useCommandStore = create<CommandState>((set) => ({
  groups: new Map(),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  shortcutsOpen: false,
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  armed: false,
  holds: 0,
}))

export const allCommands = (groups: CommandState['groups']) => [...groups.values()].flat()

export const usableCommands = (groups: CommandState['groups']) =>
  allCommands(groups).filter(({ usable }) => usable !== false)

export const worksInPane = ({ panes }: Command, activePane: string | undefined) =>
  !panes || panes.some((pane) => pane === activePane)

const worksOn = ({ shortcutPage }: Command, openPath: string | undefined) =>
  shortcutPage === undefined ||
  openPath === shortcutPage ||
  openPath?.startsWith(`${shortcutPage}/`) === true

export const prefixCommands = (
  groups: CommandState['groups'],
  openPath: string | undefined,
  activePane: string | undefined,
) =>
  usableCommands(groups).filter(
    (command) =>
      command.shortcut &&
      prefixKey(command.shortcut) &&
      worksOn(command, openPath) &&
      worksInPane(command, activePane),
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

export type ListedCommand = Omit<Command, 'usable' | 'run'>

/**
 * The dialog of the keys lists every key at all times. This is the entry of a command that a part
 * of a page registers itself while it can run. See useButtonCommand.
 */
export const onlyListed = (command: ListedCommand): Command => ({
  ...command,
  usable: false,
  run: () => {},
})

export function useHoldShortcuts() {
  useEffect(() => {
    // Counted, as a menu closes only after the dialog it opened is there.
    const add = (by: number) => useCommandStore.setState(({ holds }) => ({ holds: holds + by }))
    add(1)
    return () => add(-1)
  }, [])
}

/** Runs in the capture phase, so while armed no key reaches a pane or types a letter. */
function handlePrefix(event: KeyboardEvent, openPath: string | undefined) {
  const { groups, paletteOpen, setPaletteOpen, armed, holds } = useCommandStore.getState()
  if (holds) {
    return
  }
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
  if (isPrefix(event)) {
    useCommandStore.setState({ armed: false })
    return
  }
  if (openPath !== undefined && matchesShortcut(event, 'mod+k')) {
    useCommandStore.setState({ armed: false })
    setPaletteOpen(true)
    return
  }
  const { key, code, metaKey, altKey, shiftKey } = event
  // Ctrl may still be held from the prefix.
  const second = { key, code, metaKey, altKey, shiftKey, ctrlKey: false }
  const { activeName } = usePaneStore.getState()
  const found = prefixCommands(groups, openPath, activeName).filter(({ shortcut }) =>
    matchesShortcut(second, prefixKey(shortcut!)!),
  )
  // "prefix tab" also matches Shift+Tab, so the key that names Shift goes first.
  const command = found.findLast(({ shortcut }) => shortcut!.includes('shift+')) ?? found.at(-1)
  // Still armed while it runs, so a field it moves away from can tell the prefix from a click.
  command?.run()
  useCommandStore.setState({ armed: false })
}

function handleShortcut(event: KeyboardEvent, openPath: string | undefined) {
  const { groups, paletteOpen, setPaletteOpen, holds } = useCommandStore.getState()
  if (holds || event.defaultPrevented || event.isComposing || event.repeat) {
    return
  }

  if (openPath !== undefined && matchesShortcut(event, 'mod+k')) {
    event.preventDefault()
    setPaletteOpen(!paletteOpen)
    return
  }
  if (paletteOpen) {
    return
  }

  const command = usableCommands(groups).findLast(
    (found) =>
      found.shortcut !== undefined &&
      prefixKey(found.shortcut) === undefined &&
      worksOn(found, openPath) &&
      matchesShortcut(event, found.shortcut) &&
      (found.shortcut.startsWith('mod+') || found.worksWhileTyping || !isTyping(event.target)),
  )
  if (!command) {
    return
  }
  event.preventDefault()
  command.run()
}

/**
 * Mount one at a time. A screen outside the app shell has no path, and no palette either: opening it
 * there would show nothing and stop the prefix.
 */
export function useShortcutListener(openPath?: string) {
  useEffect(() => {
    const listenFirst = (event: KeyboardEvent) => handlePrefix(event, openPath)
    const listen = (event: KeyboardEvent) => handleShortcut(event, openPath)
    const disarm = () => useCommandStore.setState({ armed: false })
    globalThis.addEventListener('keydown', listenFirst, { capture: true })
    globalThis.addEventListener('keydown', listen)
    globalThis.addEventListener('blur', disarm)
    return () => {
      disarm()
      globalThis.removeEventListener('keydown', listenFirst, { capture: true })
      globalThis.removeEventListener('keydown', listen)
      globalThis.removeEventListener('blur', disarm)
    }
  }, [openPath])
}
