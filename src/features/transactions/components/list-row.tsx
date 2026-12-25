import type { MouseEvent, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { transactionStop } from '../logic/day-entries'
import { openTransaction } from '../utils/choose-transaction'
import { isSelectClick } from '../logic/selection'
import { SelectableRow } from './selectable-row'

export interface ListRowState {
  chosen: boolean
  /** The line just entered in the add pane. */
  isNew: boolean
  /** The row is selected in the batch grid. */
  inGrid: boolean
  tabbable: boolean
  /** Whether it is one of the selected. Undefined while none is, and then it has no checkbox. */
  selected: boolean | undefined
  onSelect: (isRange: boolean) => void
}

interface ListRowProps extends ListRowState {
  id: string
  /** What it is, then its amount. */
  children: ReactNode
}

export function ListRow({
  id,
  chosen,
  isNew,
  inGrid,
  tabbable,
  selected,
  onSelect,
  children,
}: ListRowProps) {
  function onClick(event: MouseEvent) {
    // First, as a range starts at the row that is current until now.
    if (isSelectClick(event)) {
      onSelect(event.shiftKey)
    }
    openTransaction(id)
  }

  return (
    <SelectableRow stop={transactionStop(id)} checked={selected} onSelect={onSelect}>
      <button
        type="button"
        id={transactionStop(id)}
        aria-pressed={chosen}
        aria-current={isNew || undefined}
        data-in-grid={inGrid || undefined}
        tabIndex={tabbable ? 0 : -1}
        onClick={onClick}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-br-[inherit] px-3.5 py-1.5 text-left first:rounded-bl-[inherit] -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
          isNew && 'bg-notice-soft',
          inGrid && 'ring-2 ring-accent ring-inset',
        )}
      >
        {children}
      </button>
    </SelectableRow>
  )
}
