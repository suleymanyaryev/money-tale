import { useEffect, useRef, type ComponentProps, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import {
  gridFields,
  rejectionKey,
  shownColumns,
  type CellEnd,
  type GridField,
  type GridRow,
} from '../logic/cell-value'
import { gridKey } from '../logic/grid-keys'
import { editableColumns } from '../logic/editable-columns'
import { transferCells } from '../logic/transfer-cells'
import type { RateList } from '../logic/list-rate'
import type { LastUsed } from '../logic/quick-line'
import { useFolded } from '../hooks/use-folded'
import { useGrid } from '../stores/grid'
import { editCell, editStart } from '../utils/edit-cell'
import { editTransfer, transferEditStart } from '../utils/edit-transfer'
import { noteRowsEntered } from '../utils/entering-visit'
import { selectCell } from '../utils/grid-selection'
import { finishEdit } from '../utils/keep-edited-field'
import { BatchHead } from './batch-head'
import { BatchRow } from './batch-row'
import { LastBought } from './last-bought'
import { TransferBatchRow } from './transfer-batch-row'

interface BatchGridProps {
  today: string
  /** The date of the add pane, or of the open receipt. */
  date: string
  /** The rows are those of the open receipt. */
  onReceipt?: boolean
  rows: GridRow[]
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  names: MarkerNames
  lastUsed: LastUsed
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  rates: RateList
}

export function BatchGrid({
  today,
  date,
  onReceipt = false,
  rows,
  looks,
  items,
  names,
  lastUsed,
  categories,
  wallets,
  rates,
}: BatchGridProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  // Held by the selected cell while it is not edited, so the keys go to it.
  const focusRef = useRef<HTMLTableCellElement>(null)
  // An edit kept because the focus moved elsewhere must not pull the focus back.
  const leftRef = useRef(false)
  useEffect(() => {
    if (leftRef.current) {
      leftRef.current = false
      return
    }
    focusRef.current?.focus()
  }, [selected, editing])
  const { folded, watchWidth } = useFolded(leaveFoldedCell)
  const columns = shownColumns(folded)
  const newestId = rows.findLast(({ saved }) => saved)?.id
  useEffect(() => {
    const row = document.querySelector(`[data-row="${CSS.escape(newestId ?? '')}"]`)
    row?.scrollIntoView({ block: 'nearest' })
  }, [newestId])
  const selectedRow = rows.findIndex(({ id }) => id === selected?.rowId)

  /** An event or note that is selected goes on in the More cell, which holds it now. */
  function leaveFoldedCell(grid: HTMLElement) {
    const now = useGrid.getState()
    const kept = shownColumns(true)
    if (!now.selected || kept.some(({ col }) => col === now.selected!.col)) {
      return
    }
    const hasFocus = grid.contains(document.activeElement)
    if (now.editing !== undefined) {
      void finishEdit()
    }
    leftRef.current = !hasFocus
    useGrid.setState({ selected: { ...now.selected, col: kept.at(-1)!.col }, editing: undefined })
  }

  if (rows.length === 0) {
    return (
      <div className="grid content-center justify-items-center gap-1 py-10 text-center text-muted">
        <b className="text-ink">
          {onReceipt ? 'No lines on this receipt yet' : 'Nothing in this batch yet'}
        </b>
        <span>
          Each line is saved when you press Enter, shows here, and lands in its day on the left.
        </span>
      </div>
    )
  }

  const active = {
    categories: categories.filter(({ archived }) => !archived),
    wallets: wallets.filter(({ archived }) => !archived),
  }
  // The keys walk over the cells that can be edited.
  const size = { cols: rows.map((row) => editableColumns(row, columns).map(({ col }) => col)) }
  const selectedField = selected && gridFields[selected.col]!
  const refusedField =
    selectedField && rows[selectedRow]?.transfer ? transferCells[selectedField] : selectedField
  const reason =
    selected && refusedField && rejected[rejectionKey(selected.rowId, refusedField)]?.reason

  function listsFor(row: GridRow) {
    return {
      currency: wallets.find(({ id }) => id === row.walletId)!.currency,
      rates,
      today,
      batchDate: date,
      onReceipt,
      folded,
      items,
      ...names,
      lastUsed,
      categories,
      wallets,
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!selected || selectedRow === -1) {
      return
    }
    const action = gridKey({ row: selectedRow, col: selected.col, editing: false }, event, size)
    if (!action) {
      return
    }
    event.preventDefault()
    const row = rows[selectedRow]!
    if (action.kind === 'select') {
      selectCell(rows[action.to.row]!.id, action.to.col)
    } else if (action.kind === 'edit') {
      const field = gridFields[selected.col]!
      const start = row.transfer
        ? transferEditStart(row.transfer, transferCells[field]!, listsFor(row))
        : editStart(row, field, listsFor(row))
      useGrid.setState({ editing: action.text ?? start })
    }
  }

  async function keepEdit(row: GridRow, field: GridField, end: CellEnd) {
    const lists = listsFor(row)
    const start = row.transfer
      ? transferEditStart(row.transfer, transferCells[field]!, lists)
      : editStart(row, field, lists)
    const change = await (row.transfer
      ? editTransfer(row.transfer, transferCells[field]!, end, lists)
      : editCell(row, field, end, lists))
    // An empty row counts when it is saved.
    if (row.saved && change && end.text !== start) {
      noteRowsEntered()
    }
  }

  async function onEnd(
    row: GridRow,
    field: GridField,
    end: CellEnd,
    key: Parameters<typeof gridKey>[1] | undefined,
  ) {
    if (!key) {
      leftRef.current = true
      useGrid.setState({ editing: undefined })
      await keepEdit(row, field, end)
      return
    }
    const action = gridKey({ row: selectedRow, col: selected!.col, editing: true }, key, size)
    if (action?.kind === 'keep') {
      selectCell(rows[action.to.row]!.id, action.to.col)
      await keepEdit(row, field, end)
    } else {
      useGrid.setState({ editing: undefined })
    }
  }

  return (
    <div className={cn('grid min-h-0 content-start', onReceipt && 'pt-3')}>
      <div
        ref={watchWidth}
        className={cn('min-h-0 overflow-auto lg:@container', onReceipt ? 'px-3' : 'px-5')}
      >
        <table
          role="grid"
          aria-label="Batch"
          onKeyDown={onKeyDown}
          className="w-full min-w-[900px] text-left lg:min-w-0 lg:text-[13px]"
        >
          <BatchHead columns={columns} folded={folded} />
          <tbody>
            {rows.map((row, rowIndex) => {
              const props = {
                columns,
                folded,
                first: rowIndex === 0,
                lists: listsFor(row),
                editorLists: { items, ...names, ...active, lastUsed, onReceipt, folded },
                onEnd: (field, end, key) => void onEnd(row, field, end, key),
                focusRef,
              } satisfies Partial<ComponentProps<typeof BatchRow>>
              const { transfer } = row
              return transfer ? (
                <TransferBatchRow key={row.id} row={{ ...row, transfer }} {...props} />
              ) : (
                <BatchRow
                  key={row.id}
                  row={row}
                  look={row.categoryId ? looks.get(row.categoryId) : undefined}
                  {...props}
                />
              )
            })}
          </tbody>
        </table>
      </div>
      {/* It keeps its place with nothing to say, so the grid keeps its height. */}
      <p className="min-h-5 px-5 pt-1 text-xs text-muted">
        {selectedRow !== -1 && (
          <LastBought
            row={rows[selectedRow]!}
            names={names}
            currency={listsFor(rows[selectedRow]!).currency}
          />
        )}
      </p>
      {reason && (
        <p role="status" className="px-5 pt-1 text-xs font-semibold text-danger">
          Not kept. {reason}
        </p>
      )}
    </div>
  )
}
