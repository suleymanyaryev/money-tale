import type { RefObject } from 'react'
import { CategoryIcon } from '@/shared/category/category-icon'
import { debtCategory } from '@/shared/category/built-in-categories'
import { cn } from '@/shared/lib/cn'
import { editableAmount } from '@/shared/money/money'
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
import { columnLook } from '../logic/column-looks'
import { editableColumns } from '../logic/editable-columns'
import type { Folded } from '../logic/folded'
import { gridKey } from '../logic/grid-keys'
import { isDebt } from '../logic/is-debt'
import { useGrid } from '../stores/grid'
import { CellEditor } from './cell-editor'
import { GridCell } from './grid-cell'
import { RowMarks } from './row-marks'
import { RowReasons } from './row-reasons'

interface EnteredRowProps {
  row: GridRow
  /** Those the grid has room for. */
  columns: GridColumn[]
  folded: Folded
  /** With nothing selected, the first cell of the first row is where Tab lands. */
  first: boolean
  look: CategoryLook | undefined
  lists: Parameters<typeof cellText>[2]
  editorLists: Parameters<typeof CellEditor>[0]['lists']
  onEnd: (field: GridField, end: CellEnd, key: Parameters<typeof gridKey>[1] | undefined) => void
  /** For the selected cell, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
}

export function EnteredRow({
  row,
  columns,
  folded,
  first,
  look,
  lists,
  editorLists,
  onEnd,
  focusRef,
}: EnteredRowProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const last = useLastPrice(row, lists.currency)
  const onDebt = isDebt(row)
  const editable = editableColumns(row, columns)
  const refused = gridFields.some((field) => rejected[rejectionKey(row.id, field)])
  const { reasons = [] } = row
  return (
    <>
      <tr data-row={row.id} className={cn('h-10 border-edge', reasons.length === 0 && 'border-b')}>
        {columns.map((column) => {
          const { field, col } = column
          const isSelected = selected?.rowId === row.id && selected.col === col
          return editable.includes(column) ? (
            <GridCell
              key={field}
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
              lists={{ ...editorLists, noShopOrEvent: onDebt }}
              proposal={
                field === 'amount' && last?.proposal
                  ? editableAmount(last.proposal, lists.currency)
                  : undefined
              }
              onEnd={(end, key) => onEnd(field, end, key)}
              focusRef={focusRef}
            />
          ) : (
            <td
              key={field}
              role="gridcell"
              title={field === 'category' ? debtCategory.name : undefined}
              className={cn('px-1', columnLook(field, folded))}
            >
              {field === 'category' && (
                <>
                  {look && (
                    <span className="hidden lg:@max-[520px]:block">
                      <CategoryIcon icon={look.icon} color={look.color} size={24} />
                    </span>
                  )}
                  <span className="block truncate font-semibold lg:@max-[520px]:sr-only">
                    {debtCategory.name}
                  </span>
                </>
              )}
            </td>
          )
        })}
        <RowMarks row={row} refused={refused} />
      </tr>
      {reasons.length > 0 && <RowReasons reasons={reasons} span={columns.length + 1} />}
    </>
  )
}
