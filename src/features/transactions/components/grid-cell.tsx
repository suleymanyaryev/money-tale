import type { RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { CategoryLook } from '../logic/category-looks'
import { columnLooks } from '../logic/column-looks'
import type { GridField, GridRow } from '../logic/cell-value'
import { selectCell } from '../utils/grid-selection'
import { CellContent } from './cell-content'
import { CellEditor } from './cell-editor'

interface GridCellProps {
  row: GridRow
  field: GridField
  col: number
  tabbable: boolean
  selected: boolean
  /** The text the edit starts with, while this cell is edited. */
  editing: string | undefined
  rejection: { text: string; reason: string } | undefined
  text: string
  look: CategoryLook | undefined
  currency: CurrencyCode
  lists: Parameters<typeof CellEditor>[0]['lists']
  onEnd: Parameters<typeof CellEditor>[0]['onEnd']
  /** For the selected cell, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
}

export function GridCell({
  row,
  field,
  col,
  tabbable,
  selected,
  editing,
  rejection,
  text,
  look,
  currency,
  lists,
  onEnd,
  focusRef,
}: GridCellProps) {
  return (
    <td
      ref={selected && editing === undefined ? focusRef : undefined}
      role="gridcell"
      tabIndex={tabbable ? 0 : -1}
      aria-selected={selected}
      aria-invalid={rejection ? true : undefined}
      title={rejection?.reason}
      onFocus={() => !selected && selectCell(row.id, col)}
      className={cn(
        'px-2 outline-none',
        field === 'item' && 'font-semibold',
        columnLooks[field],
        // It takes the whole quantity too, so its editor reaches over the cells after it.
        field === 'qty' &&
          'relative [&_input]:absolute [&_input]:inset-y-1.5 [&_input]:left-1 [&_input]:z-1 [&_input]:w-40',
        field === 'size' && 'text-muted',
        field === 'people' && 'text-(--color-cat-teal)',
        field === 'tags' && 'text-(--color-cat-amber)',
        field === 'event' && 'text-(--color-cat-purple)',
        selected && 'bg-tint ring-2 ring-accent ring-inset',
        rejection && 'bg-danger-soft text-danger',
      )}
    >
      {editing === undefined ? (
        <CellContent
          row={row}
          field={field}
          text={text}
          itemOfProduct={row.productId && lists.items.find(({ id }) => id === row.itemId)?.name}
          look={look}
          currency={currency}
          rejection={rejection}
        />
      ) : (
        <CellEditor field={field} initial={editing} lists={lists} onEnd={onEnd} />
      )}
    </td>
  )
}
