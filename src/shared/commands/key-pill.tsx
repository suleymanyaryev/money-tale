import { cn } from '@/shared/lib/cn'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { allCommands, usableCommands, useCommandStore, worksInPane } from './commands'
import { prefixKey, shortcutLabel } from './shortcut'

const places = {
  corner: '-top-1.75 -right-1.75',
  // For a button at the top right of a pane, where the number of the pane is.
  leftCorner: '-top-1.75 -left-1.75',
  top: '-top-2.25 right-1/2 translate-x-1/2',
  left: 'top-1/2 -left-3 -translate-y-1/2',
  right: 'top-1/2 -right-3 -translate-y-1/2',
}

interface KeyPillProps {
  /** The id of the command that the button runs. */
  command: string
  place?: keyof typeof places
  /** For a button that is dimmed while it is not allowed: it shows its key also then. */
  keptWhileUnusable?: boolean
}

/**
 * The prefix key of a button, on its corner while the app is armed and the key works. The button
 * has to be `relative`. Hidden from its accessible name. It lies over the border of the pane (z-20)
 * and under the bar of a scroll area (z-25).
 */
export function KeyPill({ command, place = 'corner', keptWhileUnusable }: KeyPillProps) {
  const activePane = usePaneStore((state) => state.activeName)
  const commandsOf = keptWhileUnusable ? allCommands : usableCommands
  const shortcut = useCommandStore(({ armed, groups }) =>
    armed
      ? commandsOf(groups).find((found) => found.id === command && worksInPane(found, activePane))
          ?.shortcut
      : undefined,
  )
  return (
    shortcut && (
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-22 h-4 min-w-4 rounded-lg bg-accent px-1 text-center text-[10px] leading-4 font-bold text-on-accent ring-[1.5px] ring-surface',
          places[place],
        )}
      >
        {shortcutLabel(prefixKey(shortcut)!)}
      </span>
    )
  )
}
