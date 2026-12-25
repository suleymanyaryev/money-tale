import { prefixKey, shortcutLabel, type Shortcut } from '@/shared/commands/shortcut'

/** Hidden from the accessible name, which stays the name of the page or the button. */
export function KeyBadge({ shortcut }: { shortcut: Shortcut }) {
  return (
    <span
      aria-hidden
      className="absolute -top-[3px] -right-1.5 h-3.5 min-w-3.5 rounded-sm border border-accent bg-surface px-0.5 text-center text-[10px] leading-3 font-bold text-anchor"
    >
      {shortcutLabel(prefixKey(shortcut)!)}
    </span>
  )
}
