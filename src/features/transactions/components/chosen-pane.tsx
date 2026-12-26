import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { ListedTransaction } from '../logic/day-cards'
import { transferOf } from '../logic/transfer-details'
import { useList } from '../stores/list'
import { focusDetails } from '../utils/details-selection'
import { BackToList } from './back-to-list'
import { DetailsPane } from './details-pane'
import { TransferDetails } from './transfer-details'

interface ChosenPaneProps extends Omit<ComponentProps<typeof DetailsPane>, 'row'> {
  /** The chosen one and, of a transfer, all of its rows. */
  rows: ListedTransaction[]
}

export function ChosenPane({ rows, ...props }: ChosenPaneProps) {
  const paneOpen = useList((state) => state.paneOpen)

  return (
    <Pane
      number={2}
      name="details"
      start={focusDetails}
      className={cn('grid min-h-0 min-w-0', !paneOpen && 'hidden lg:grid')}
    >
      <ScrollArea role="region" aria-label="Transaction">
        <BackToList />
        {/* On a phone the last fields can be scrolled out from under the message at the bottom. */}
        <div className="px-5 pt-4 pb-36 lg:pb-5">
          {rows[0]!.transferId ? (
            <TransferDetails transfer={transferOf(rows)} {...props} />
          ) : (
            <DetailsPane row={rows[0]!} {...props} />
          )}
        </div>
      </ScrollArea>
    </Pane>
  )
}
