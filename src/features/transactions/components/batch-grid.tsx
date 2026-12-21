import { useEffect, useRef, type KeyboardEvent } from 'react'
import { undoLatest } from '@/shared/undo/undo-store'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Kbd } from '@/shared/ui/kbd'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { CreatableList } from '../logic/suggestions'
import { gridFields, rejectionKey, type GridField, type GridRow } from '../logic/cell-value'
import { gridKey } from '../logic/grid-keys'
import { useGrid } from '../stores/grid'
import { clearBatch } from '../utils/batch-actions'
import { deleteWithUndo } from '../utils/delete-transaction'
import { editCell, editStart } from '../utils/edit-cell'
import { goToQuickLine, selectCell } from '../utils/grid-selection'
import { BatchRow } from './batch-row'

interface BatchGridProps {
  today: string
  /** The date of the add pane. */
  date: string
  rows: GridRow[]
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  names: MarkerNames
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
}

const titles: Record<GridField, string> = {
  item: 'Item',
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
  rows,
  looks,
  items,
  names,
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

  if (rows.length === 0) {
    return (
      <div className="grid content-center justify-items-center gap-1 py-10 text-center text-muted">
        <b className="text-ink">Nothing in this batch yet</b>
        <span>
          Each line is saved when you press Enter, shows here, and lands in its day on the left.
        </span>
      </div>
    )
  }

  const selectedRow = rows.findIndex(({ id }) => id === selected?.rowId)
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
      items,
      ...names,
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
      cols: gridFields.length,
    })
    if (!action) {
      return
    }
    event.preventDefault()
    const row = rows[selectedRow]!
    if (action.kind === 'select') {
      if (action.to === 'quick-line') {
        goToQuickLine()
      } else {
        selectCell(rows[action.to.row]!.id, action.to.col)
      }
    } else if (action.kind === 'edit') {
      const field = gridFields[selected.col]!
      useGrid.setState({ editing: action.text ?? editStart(row, field, listsFor(row)) })
    } else if (action.kind === 'delete') {
      const next = rows[selectedRow + 1] ?? rows[selectedRow - 1]
      if (next) {
        selectCell(next.id, selected.col)
      } else {
        goToQuickLine()
      }
      void deleteWithUndo(row.id)
    } else if (action.kind === 'undo') {
      void undoLatest()
    }
  }

  async function onEnd(
    row: GridRow,
    field: GridField,
    end: { text: string; create?: CreatableList },
    key: Parameters<typeof gridKey>[1] | undefined,
  ) {
    if (!key) {
      leftRef.current = true
      useGrid.setState({ editing: undefined })
      await editCell(row, field, end.text, listsFor(row), end.create)
      return
    }
    const action = gridKey({ row: selectedRow, col: selected!.col, editing: true }, key, {
      rows: rows.length,
      cols: gridFields.length,
    })
    if (action?.kind === 'keep') {
      if (action.to === 'quick-line') {
        goToQuickLine()
      } else {
        selectCell(rows[action.to.row]!.id, action.to.col)
      }
      await editCell(row, field, end.text, listsFor(row), end.create)
    } else {
      useGrid.setState({ editing: undefined })
    }
  }

  return (
    <div className="grid min-h-0 content-start">
      <div className="min-h-0 overflow-auto px-5">
        <table
          role="grid"
          aria-label="Batch"
          onKeyDown={onKeyDown}
          className="w-full min-w-[660px] text-left"
        >
          <thead className="sticky top-0 z-10 bg-page text-xs text-muted">
            <tr>
              {gridFields.map((field) => (
                <th
                  key={field}
                  scope="col"
                  className={cn('px-2 py-1.5 font-normal', field === 'amount' && 'text-right')}
                >
                  {titles[field]}
                </th>
              ))}
              <th scope="col" className="px-2 py-1.5 font-normal">
                <span className="flex items-center justify-end gap-2">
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
                  first={rowIndex === 0}
                  look={row.categoryId ? looks.get(row.categoryId) : undefined}
                  lists={lists}
                  editorLists={{ items, ...names, ...active }}
                  onEnd={(field, end, key) => void onEnd(row, field, end, key)}
                  focusRef={focusRef}
                />
              )
            })}
          </tbody>
        </table>
      </div>
      {reason && (
        <p role="status" className="px-5 pt-1 text-xs font-semibold text-danger">
          Not kept. {reason}
        </p>
      )}
    </div>
  )
}
