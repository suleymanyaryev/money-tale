import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { ScrollArea } from './scroll-area'

/** The look of the suggestion popover, for the popups of Base UI. */
export const popupClass =
  'flex max-h-[min(20rem,var(--available-height))] max-w-(--available-width) min-w-(--anchor-width) flex-col overflow-hidden rounded-xl border border-edge bg-surface text-sm text-ink shadow-lg outline-none'

/** To render the list of Base UI with, so that the list is what scrolls. */
export const popupList = <ScrollArea contentClassName="py-1" />

// The tint alone does not show in the dark theme, where the popup has the same colour.
export const optionClass =
  'group flex min-h-8 cursor-pointer items-center gap-3 px-3 outline-none data-highlighted:bg-tint data-highlighted:shadow-[inset_3px_0_var(--color-action)]'

export function OptionContent({ children, detail }: { children: ReactNode; detail?: string }) {
  return (
    <>
      <span className="truncate">{children}</span>
      {detail && <span className="ml-auto shrink-0 pl-1 text-muted tabular-nums"> {detail}</span>}
      <Check
        size={14}
        strokeWidth={3}
        aria-hidden
        className={`invisible shrink-0 text-anchor group-data-selected:visible ${detail ? '' : 'ml-auto'}`}
      />
    </>
  )
}

export function PopupKeys() {
  return (
    <p className="border-t border-edge px-3 py-1 text-xs text-muted">
      ↑ ↓ choose · Enter or Tab takes · Esc closes
    </p>
  )
}

/** Tab takes as Enter does, and Base UI has no such key. */
export const takeHighlighted = (popup: HTMLElement | null) =>
  popup?.querySelector<HTMLElement>('[data-highlighted]')?.click()
