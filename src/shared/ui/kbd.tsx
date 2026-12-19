import { shortcutLabel, type Shortcut } from '@/shared/commands/shortcut'

export function Kbd({ shortcut }: { shortcut: Shortcut }) {
  return (
    <kbd className="rounded-sm border border-current px-1.5 py-0.5 font-sans text-[11px] leading-none font-medium whitespace-nowrap opacity-75">
      {shortcutLabel(shortcut)}
    </kbd>
  )
}
