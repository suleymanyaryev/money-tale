import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { undoLatest } from '@/shared/undo/undo-store'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Kbd } from '@/shared/ui/kbd'
import type { CategoryLook } from '../logic/category-looks'
import { cellText, gridFields, type GridField, type GridRow } from '../logic/cell-value'
import { gridKey } from '../logic/grid-keys'
import { useGrid } from '../stores/grid'
import { clearBatch } from '../utils/batch-actions'
import { deleteWithUndo } from '../utils/delete-transaction'
import { editCell } from '../utils/edit-cell'
import { goToQuickLine, selectCell } from '../utils/grid-selection'
import { CategoryLabel } from './category-label'
import { CellEditor } from './cell-editor'
import { FinishMark } from './finish-mark'

interface BatchGridProps {
  today: string
  rows: GridRow[]
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
}

const titles: Record<GridField, string> = {
  item: 'Item',
  amount: 'Amount',
  category: 'Category',
  wallet: 'Wallet',
  note: 'Note',
}

export function BatchGrid({ today, rows, looks, items, categories, wallets }: BatchGridProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  // Held by the selected cell while it is not edited, so the keys go to it.
  const focusRef = useRef<HTMLTableCellElement>(null)
  useEffect(() => focusRef.current?.focus(), [selected, editing])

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
  const reason = selected && rejected[`${selected.rowId}:${gridFields[selected.col]}`]?.reason

  function listsFor(row: GridRow) {
    return {
      currency: wallets.find(({ id }) => id === row.walletId)!.currency,
      today,
      items,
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
    // The section shortcuts of the app must not see the keys the grid owns.
    event.preventDefault()
    event.stopPropagation()
    const row = rows[selectedRow]!
    if (action.kind === 'select') {
      if (action.to === 'quick-line') {
        goToQuickLine()
      } else {
        selectCell(rows[action.to.row]!.id, action.to.col)
      }
    } else if (action.kind === 'edit') {
      const field = gridFields[selected.col]!
      const text =
        action.text ?? rejected[`${row.id}:${field}`]?.text ?? cellText(row, field, listsFor(row))
      useGrid.setState({ editing: text })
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
    end: { text: string; create: boolean },
    key: Parameters<typeof gridKey>[1],
  ) {
    const action = gridKey({ row: selectedRow, col: selected!.col, editing: true }, key, {
      rows: rows.length,
      cols: gridFields.length,
    })
    if (action?.kind === 'keep') {
      const lists = listsFor(row)
      const unchanged =
        end.text === cellText(row, field, lists) && rejected[`${row.id}:${field}`] === undefined
      if (action.to === 'quick-line') {
        goToQuickLine()
      } else {
        selectCell(rows[action.to.row]!.id, action.to.col)
      }
      if (!unchanged) {
        await editCell(row, field, end.text, lists, end.create)
      }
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
                More
              </th>
              <th scope="col" className="px-2 py-1.5 font-normal">
                <span className="flex items-center justify-end gap-2">
                  Stored
                  <button
                    type="button"
                    onClick={clearBatch}
                    className="flex items-center gap-1 rounded-ui px-1 hover:bg-tint"
                  >
                    Clear <Kbd shortcut="alt+c" />
                  </button>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => {
              const wallet = wallets.find(({ id }) => id === row.walletId)!
              const lists = listsFor(row)
              const refused = gridFields.some((field) => rejected[`${row.id}:${field}`])
              return (
                <tr key={row.id} className="h-10 border-b border-edge">
                  {gridFields.map((field, col) => (
                    <GridCell
                      key={field}
                      row={row}
                      field={field}
                      col={col}
                      tabbable={
                        selected
                          ? selected.rowId === row.id && selected.col === col
                          : rowIndex === 0 && col === 0
                      }
                      selected={selected?.rowId === row.id && selected.col === col}
                      editing={
                        selected?.rowId === row.id && selected.col === col ? editing : undefined
                      }
                      rejection={rejected[`${row.id}:${field}`]}
                      text={cellText(row, field, lists)}
                      look={row.categoryId ? looks.get(row.categoryId) : undefined}
                      currency={wallet.currency}
                      lists={{ items, ...active }}
                      onEnd={(end, key) => void onEnd(row, field, end, key)}
                      focusRef={focusRef}
                    />
                  ))}
                  <td className="px-2" />
                  <td className="px-2">
                    <span className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {refused && (
                        <span className="rounded-sm bg-[var(--color-error-soft)] px-1 text-xs text-danger">
                          not kept
                        </span>
                      )}
                      {row.saved ? (
                        <>
                          {row.toFinish && <FinishMark />}
                          <span className={cn('tabular-nums', row.amount! > 0 && 'text-good')}>
                            {formatAmount(row.amount!, wallet.currency)} {wallet.currency}
                          </span>
                        </>
                      ) : (
                        <span className="rounded-sm bg-tint px-1 text-xs text-muted">
                          not saved
                        </span>
                      )}
                    </span>
                  </td>
                </tr>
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

function GridCell({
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
        field === 'amount' && 'text-right tabular-nums',
        selected && 'bg-tint ring-2 ring-accent ring-inset',
        rejection && 'bg-[var(--color-error-soft)] text-danger',
      )}
    >
      {editing === undefined ? (
        <CellContent
          row={row}
          field={field}
          text={text}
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

function CellContent({
  row,
  field,
  text,
  look,
  currency,
  rejection,
}: Pick<GridCellProps, 'row' | 'field' | 'text' | 'look' | 'currency' | 'rejection'>) {
  if (rejection) {
    return <span className="truncate">{rejection.text}</span>
  }
  if (field === 'category' && look) {
    return <CategoryLabel look={look} size={24} />
  }
  if (field === 'amount') {
    return row.amount === null ? '' : formatAmount(Math.abs(row.amount), currency)
  }
  return <span className="truncate">{text}</span>
}
