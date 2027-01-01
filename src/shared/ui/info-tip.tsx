import { Popover } from '@base-ui/react/popover'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

interface InfoTipProps {
  /** What a screen reader says for the icon. Needed when there are no words. */
  name?: string
  /** The words of the button. Without them it is the info icon alone. */
  children?: ReactNode
  /** The edge of the button that the text lines up with: `end` at the right of a row. */
  align?: 'start' | 'end'
  text: string
}

/** An explanation that shows under its button on a click, a tap or Enter, and never on hover, which a phone has not. */
export function InfoTip({ name, children, align = 'start', text }: InfoTipProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={name}
        className={cn(
          // What takes a tap is larger than what shows.
          'relative inline-flex items-center gap-1.5 rounded-ui font-normal text-muted after:absolute after:-inset-2.5 hover:text-ink data-popup-open:text-ink',
          !children && 'size-5 justify-center rounded-full',
        )}
      >
        {children ?? <Info aria-hidden className="size-4" />}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className="z-50"
        >
          <Popover.Popup className="max-w-[min(20rem,var(--available-width))] rounded-xl border border-field bg-surface px-3 py-2 text-sm font-normal text-ink shadow-lg outline-none">
            {/* The text is also the name of the popup, which a screen reader then reads on opening. */}
            <Popover.Title render={<p />}>{text}</Popover.Title>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
