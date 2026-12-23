import { Fragment, type RefObject } from 'react'
import { debtCategory } from '@/shared/category/built-in-categories'
import { cn } from '@/shared/lib/cn'
import { signedAmount } from '@/shared/money/amount-text'
import { editableAmount, formatAmount } from '@/shared/money/money'
import { useLastPrice } from '../hooks/use-last-price'
import type { CategoryLook } from '../logic/category-looks'
import {
  cellText,
  gridFields,
  rejectionKey,
  type CellEnd,
  type GridColumn,
  type GridField,
  type GridRow,
} from '../logic/cell-value'
import { columnLook, storedLook } from '../logic/column-looks'
import { editableColumns } from '../logic/editable-columns'
import { gridKey } from '../logic/grid-keys'
import { useGrid } from '../stores/grid'
import { CellEditor } from './cell-editor'
import { FinishMark } from './finish-mark'
import { GridCell } from './grid-cell'
import { LastCell } from './last-cell'
import { RefundMark } from './refund-mark'

interface BatchRowProps {
  row: GridRow
  /** Those the grid has room for. */
  columns: GridColumn[]
  folded: boolean
  /** With nothing selected, the first cell of the first row is where Tab lands. */
  first: boolean
  look: CategoryLook | undefined
  lists: Parameters<typeof cellText>[2]
  editorLists: Parameters<typeof CellEditor>[0]['lists']
  onEnd: (field: GridField, end: CellEnd, key: Parameters<typeof gridKey>[1] | undefined) => void
  /** For the selected cell, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
}

export function BatchRow({
  row,
  columns,
  folded,
  first,
  look,
  lists,
  editorLists,
  onEnd,
  focusRef,
}: BatchRowProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const last = useLastPrice(row, lists.currency)
  const isDebt = row.categoryId === debtCategory.id
  const editable = editableColumns(row, columns)
  const refused = gridFields.some((field) => rejected[rejectionKey(row.id, field)])
  return (
    <tr data-row={row.id} className="h-10 border-b border-edge">
      {columns.map((column) => {
        const { field, col, beforeLast } = column
        const isSelected = selected?.rowId === row.id && selected.col === col
        return (
          <Fragment key={field}>
            {editable.includes(column) ? (
              <GridCell
                row={row}
                field={field}
                col={col}
                folded={folded}
                tabbable={selected ? isSelected : first && column === editable[0]}
                selected={isSelected}
                editing={isSelected ? editing : undefined}
                rejection={rejected[rejectionKey(row.id, field)]}
                text={cellText(row, field, lists)}
                look={look}
                currency={lists.currency}
                // As on a receipt, so More suggests no shop, and no event in a folded grid.
                lists={isDebt ? { ...editorLists, onReceipt: true, folded: false } : editorLists}
                proposal={
                  field === 'amount' && last?.proposal
                    ? editableAmount(last.proposal, lists.currency)
                    : undefined
                }
                onEnd={(end, key) => onEnd(field, end, key)}
                focusRef={focusRef}
              />
            ) : (
              <td role="gridcell" className={cn('px-1', columnLook(field, folded))}>
                {field === 'category' && (
                  <span className="block truncate font-semibold">{debtCategory.name}</span>
                )}
              </td>
            )}
            {beforeLast && (
              <LastCell row={row} last={last} names={lists} currency={lists.currency} />
            )}
          </Fragment>
        )
      })}
      <td className={cn('px-1', storedLook)}>
        <span className="flex items-center justify-end gap-1.5 overflow-hidden whitespace-nowrap">
          {refused && (
            <span className="rounded-sm bg-danger-soft px-1 text-xs text-danger">not kept</span>
          )}
          {row.saved ? (
            <>
              {row.toFinish && <FinishMark />}
              {row.refund && <RefundMark />}
              <span
                className={cn('truncate tabular-nums', !isDebt && row.amount! > 0 && 'text-good')}
              >
                {isDebt
                  ? signedAmount(row.amount!, lists.currency)
                  : `${formatAmount(row.amount!, lists.currency)} ${lists.currency}`}
              </span>
            </>
          ) : (
            <span className="rounded-sm bg-tint px-1 text-xs text-muted">not saved</span>
          )}
        </span>
      </td>
    </tr>
  )
}
