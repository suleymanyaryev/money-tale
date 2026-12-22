import { Fragment, useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Kbd } from '@/shared/ui/kbd'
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
import { columnLook, lastLook, storedLook } from '../logic/column-looks'
import { gridKey } from '../logic/grid-keys'
import type { LastUsed } from '../logic/pick-item'
import { useFolded } from '../hooks/use-folded'
import { useGrid } from '../stores/grid'
import { clearBatch } from '../utils/batch-actions'
import { editCell, editStart } from '../utils/edit-cell'
import { selectCell } from '../utils/grid-selection'
import { finishEdit } from '../utils/keep-edited-field'
import { BatchRow } from './batch-row'
import { LastBought } from './last-bought'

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
}

const titles: Record<GridField, string> = {
  item: 'Item',
  qty: 'Qty',
  unit: 'Unit',
  size: 'Size',
  'per unit': 'Per unit',
  amount: 'Amount',
  category: 'Category',
  wallet: 'Wallet',
  people: 'People',
  tags: 'Tags',
  event: 'Event',
  note: 'Note',
  more: 'More',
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
  const reason =
    selected && rejected[rejectionKey(selected.rowId, gridFields[selected.col]!)]?.reason

  function listsFor(row: GridRow) {
    return {
      currency: wallets.find(({ id }) => id === row.walletId)!.currency,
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
    const action = gridKey({ row: selectedRow, col: selected.col, editing: false }, event, {
      rows: rows.length,
      cols: columns.map(({ col }) => col),
    })
    if (!action) {
      return
    }
    event.preventDefault()
    const row = rows[selectedRow]!
    if (action.kind === 'select') {
      selectCell(rows[action.to.row]!.id, action.to.col)
    } else if (action.kind === 'edit') {
      const field = gridFields[selected.col]!
      useGrid.setState({ editing: action.text ?? editStart(row, field, listsFor(row)) })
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
      await editCell(row, field, end, listsFor(row))
      return
    }
    const action = gridKey({ row: selectedRow, col: selected!.col, editing: true }, key, {
      rows: rows.length,
      cols: columns.map(({ col }) => col),
    })
    if (action?.kind === 'keep') {
      selectCell(rows[action.to.row]!.id, action.to.col)
      await editCell(row, field, end, listsFor(row))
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
          <thead className="sticky top-0 z-10 bg-page text-xs text-muted">
            <tr>
              {columns.map(({ field }) => (
                <Fragment key={field}>
                  <th
                    scope="col"
                    className={cn('truncate px-1 py-1.5 font-normal', columnLook(field, folded))}
                  >
                    {titles[field]}
                  </th>
                  {field === 'per unit' && (
                    <th scope="col" className={cn('truncate py-1.5 font-normal', lastLook)}>
                      Last
                    </th>
                  )}
                </Fragment>
              ))}
              <th scope="col" className={cn('px-1 py-1.5 font-normal', storedLook)}>
                <span className="flex flex-wrap items-center justify-end gap-x-2 overflow-hidden">
                  Stored
                  <button
                    type="button"
                    onClick={clearBatch}
                    className="flex items-center gap-1 rounded-ui px-1 text-ink hover:bg-tint"
                  >
                    Clear <Kbd shortcut="alt+c" />
                  </button>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => {
              const lists = listsFor(row)
              return (
                <BatchRow
                  key={row.id}
                  row={row}
                  columns={columns}
                  folded={folded}
                  first={rowIndex === 0}
                  look={row.categoryId ? looks.get(row.categoryId) : undefined}
                  lists={lists}
                  editorLists={{ items, ...names, ...active, lastUsed, onReceipt, folded }}
                  onEnd={(field, end, key) => void onEnd(row, field, end, key)}
                  focusRef={focusRef}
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
            shops={names.shops}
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
