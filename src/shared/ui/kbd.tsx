import { shortcutLabel } from '@/shared/commands/shortcut'

/** Shows a shortcut, the prefix on its own ("prefix"), or a plain key of a pane such as "j". */
export function Kbd({ shortcut }: { shortcut: Parameters<typeof shortcutLabel>[0] }) {
  return (
    <kbd className="rounded-sm border border-current px-1.5 py-0.5 font-sans text-[11px] leading-none font-medium whitespace-nowrap opacity-75">
      {shortcutLabel(shortcut)}
    </kbd>
  )
}
