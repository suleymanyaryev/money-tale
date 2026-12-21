import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane, stepPane } from './pane-moves'

const commands: Command[] = [
  ...[1, 2, 3].map((number) => ({
    id: `pane-${number}`,
    title: `Go to pane ${number}`,
    shortcut: `prefix ${number}` as const,
    run: () => moveToPane(number),
  })),
  { id: 'next-pane', title: 'Next pane', shortcut: 'prefix tab', run: () => stepPane(1) },
  {
    id: 'previous-pane',
    title: 'Previous pane',
    shortcut: 'prefix shift+tab',
    run: () => stepPane(-1),
  },
]

/** Mounted by the app shell, so the pane keys work on every page that has panes. */
export function usePaneCommands() {
  useCommands(commands)
}
