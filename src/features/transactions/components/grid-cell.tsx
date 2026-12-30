import type { RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { Named } from '@/shared/names/named'
import type { CategoryLook } from '../logic/category-looks'
import { columnLook } from '../logic/column-looks'
import { gridFields, nameToCreate, type GridField, type GridRow } from '../logic/cell-value'
import type { Folded } from '../logic/folded'
import { selectCell } from '../utils/grid-selection'
import { CellContent } from './cell-content'
import { CellEditor } from './cell-editor'

interface GridCellProps {
  row: GridRow
  field: GridField
  col: number
  folded: Folded
  tabbable: boolean
  selected: boolean
  /** The text the edit starts with, while this cell is edited. */
  editing: string | undefined
  rejection: { text?: string; reason: string } | undefined
  text: string
  /** A second line. The item cell has its own, which is the product. */
  below?: string
  look: CategoryLook | undefined
  currency: CurrencyCode
  lists: Parameters<typeof CellEditor>[0]['lists']
  proposal: string | undefined
  onEnd: Parameters<typeof CellEditor>[0]['onEnd']
  /** For the selected cell, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
}

const itemBesideProduct = ({ itemId, productId }: GridRow, items: Named[]) =>
  productId ? items.find(({ id }) => id === itemId)?.name : undefined

/** "Create" before an item that is made when the proposal is accepted. */
const createWord = (row: GridRow, field: GridField, items: Named[]) =>
  field === 'item' && nameToCreate(row, row.itemId, items) !== undefined ? 'Create' : undefined

export function GridCell({
  row,
  field,
  col,
  folded,
  tabbable,
  selected,
  editing,
  rejection,
  text,
  below,
  look,
  currency,
  lists,
  proposal,
  onEnd,
  focusRef,
}: GridCellProps) {
  const itemOfProduct = field === 'item' ? itemBesideProduct(row, lists.items) : undefined
  // The product is what the cell holds and edits, and it stands under its item.
  const lines = itemOfProduct ? { text: itemOfProduct, below: text } : { text, below }
  const create = createWord(row, field, lists.items)
  const whole = [create, lines.text, lines.below].filter(Boolean).join(' ')
  return (
    <td
      ref={selected && editing === undefined ? focusRef : undefined}
      role="gridcell"
      data-col={col}
      tabIndex={tabbable ? 0 : -1}
      aria-selected={selected}
      aria-invalid={rejection ? true : undefined}
      title={rejection?.reason ?? (whole || undefined)}
      onFocus={() => !selected && selectCell(row.id, col)}
      className={cn(
        // A column may be narrower than what is typed in it, so the editor reaches over its neighbours.
        'relative px-1 outline-none [&>input]:absolute [&>input]:inset-y-1.5 [&>input]:z-1 [&>input]:w-[max(calc(100%-0.5rem),min(10rem,40cqw))]',
        col > gridFields.indexOf('amount') ? '[&>input]:right-1' : '[&>input]:left-1',
        folded.length > 0 && field === 'more' && '[&>input]:w-[min(20rem,60cqw)]',
        field === 'item' && 'font-semibold',
        columnLook(field, folded),
        field === 'people' && 'text-(--color-cat-teal)',
        field === 'tags' && 'text-(--color-cat-amber)',
        field === 'event' && 'text-(--color-cat-purple)',
        // The editor has a mark of its own.
        selected && 'bg-tint ring-accent ring-inset not-has-[input]:ring-2',
        rejection && 'bg-danger-soft text-danger',
      )}
    >
      {/* It stays under the editor, so the column keeps its width. */}
      <span className={cn('block truncate', editing !== undefined && 'invisible')}>
        <CellContent
          row={row}
          field={field}
          {...lines}
          look={look}
          currency={currency}
          rejection={rejection}
          create={create}
        />
      </span>
      {editing !== undefined && (
        <CellEditor
          field={field}
          initial={editing}
          lists={lists}
          proposal={proposal}
          onEnd={onEnd}
        />
      )}
    </td>
  )
}
