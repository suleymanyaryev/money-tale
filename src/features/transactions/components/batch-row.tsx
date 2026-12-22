import { Fragment, type RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import { editableAmount, formatAmount } from '@/shared/money/money'
import { useLastPrice } from '../hooks/use-last-price'
import type { CategoryLook } from '../logic/category-looks'
import type { CreatableList } from '../logic/suggestions'
import {
  cellText,
  gridFields,
  rejectionKey,
  type GridField,
  type GridRow,
} from '../logic/cell-value'
import { storedLook } from '../logic/column-looks'
import { gridKey } from '../logic/grid-keys'
import { useGrid } from '../stores/grid'
import { CellEditor } from './cell-editor'
import { FinishMark } from './finish-mark'
import { GridCell } from './grid-cell'
import { LastCell } from './last-cell'

interface BatchRowProps {
  row: GridRow
  /** Those the grid has room for. */
  columns: { field: GridField; col: number }[]
  folded: boolean
  /** With nothing selected, the first cell of the first row is where Tab lands. */
  first: boolean
  look: CategoryLook | undefined
  lists: Parameters<typeof cellText>[2]
  editorLists: Parameters<typeof CellEditor>[0]['lists']
  onEnd: (
    field: GridField,
    end: { text: string; create?: CreatableList },
    key: Parameters<typeof gridKey>[1] | undefined,
  ) => void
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
  const refused = gridFields.some((field) => rejected[rejectionKey(row.id, field)])
  return (
    <tr data-row={row.id} className="h-10 border-b border-edge">
      {columns.map(({ field, col }) => (
        <Fragment key={field}>
          <GridCell
            row={row}
            field={field}
            col={col}
            folded={folded}
            tabbable={
              selected ? selected.rowId === row.id && selected.col === col : first && col === 0
            }
            selected={selected?.rowId === row.id && selected.col === col}
            editing={selected?.rowId === row.id && selected.col === col ? editing : undefined}
            rejection={rejected[rejectionKey(row.id, field)]}
            text={cellText(row, field, lists)}
            look={look}
            currency={lists.currency}
            lists={editorLists}
            proposal={
              field === 'amount' && last?.proposal
                ? editableAmount(last.proposal, lists.currency)
                : undefined
            }
            onEnd={(end, key) => onEnd(field, end, key)}
            focusRef={focusRef}
          />
          {field === 'per unit' && (
            <LastCell
              row={row}
              last={last}
              shops={lists.shops}
              units={lists.units}
              currency={lists.currency}
            />
          )}
        </Fragment>
      ))}
      <td className={cn('px-1', storedLook)}>
        <span className="flex items-center justify-end gap-1.5 overflow-hidden whitespace-nowrap">
          {refused && (
            <span className="rounded-sm bg-danger-soft px-1 text-xs text-danger">not kept</span>
          )}
          {row.saved ? (
            <>
              {row.toFinish && <FinishMark />}
              <span className={cn('truncate tabular-nums', row.amount! > 0 && 'text-good')}>
                {formatAmount(row.amount!, lists.currency)} {lists.currency}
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
