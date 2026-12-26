import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane, stepPane } from './pane-moves'

/** The strip leaves them out, as the pane numbers show while armed. */
export const paneCommands: Command[] = [
  ...([1, 2, 3] as const).map((number) => ({
    id: `pane-${number}`,
    title: `Go to pane ${number}`,
    shortcut: `prefix ${number}` as const,
    group: 'Navigation',
    run: () => moveToPane(number),
  })),
  {
    id: 'next-pane',
    title: 'Next pane',
    shortcut: 'prefix tab',
    group: 'Navigation',
    run: () => stepPane(1),
  },
  {
    id: 'previous-pane',
    title: 'Previous pane',
    shortcut: 'prefix shift+tab',
    group: 'Navigation',
    run: () => stepPane(-1),
  },
]

/** Mounted by the app shell, so the pane keys work on every page that has panes. */
export function usePaneCommands() {
  useCommands(paneCommands)
}
