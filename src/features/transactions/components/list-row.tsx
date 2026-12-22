import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { transactionStop } from '../logic/day-entries'
import { chooseTransaction } from '../utils/choose-transaction'

export interface ListRowState {
  chosen: boolean
  /** The line just entered in the add pane. */
  isNew: boolean
  /** The row is selected in the batch grid. */
  inGrid: boolean
  tabbable: boolean
}

interface ListRowProps extends ListRowState {
  id: string
  /** What it is, then its amount. */
  children: ReactNode
}

export function ListRow({ id, chosen, isNew, inGrid, tabbable, children }: ListRowProps) {
  return (
    <li>
      <button
        type="button"
        id={transactionStop(id)}
        aria-pressed={chosen}
        aria-current={isNew || undefined}
        data-in-grid={inGrid || undefined}
        tabIndex={tabbable ? 0 : -1}
        onClick={() => chooseTransaction(id)}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 py-1.5 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
          isNew && 'bg-notice-soft',
          inGrid && 'ring-2 ring-accent ring-inset',
        )}
      >
        {children}
      </button>
    </li>
  )
}
