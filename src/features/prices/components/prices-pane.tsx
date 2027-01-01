import type { ReactNode } from 'react'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'

/** The keyboard starts on the newest purchase, and with none on the first control. */
const focusNewest = (pane: HTMLElement) =>
  (
    pane.querySelector<HTMLElement>('[data-purchase]') ??
    pane.querySelector<HTMLElement>('a, button')
  )?.focus()

/** The one pane of the page. Mount it once there is something to show, as it takes the keyboard then. */
export function PricesPane({ children }: { children: ReactNode }) {
  return (
    <Panes entry={1}>
      <Pane start={focusNewest} className="h-full">
        <ScrollArea
          role="region"
          aria-label="Price history"
          className="h-full"
          contentClassName="grid max-w-4xl gap-4 p-5"
        >
          {children}
        </ScrollArea>
      </Pane>
    </Panes>
  )
}
