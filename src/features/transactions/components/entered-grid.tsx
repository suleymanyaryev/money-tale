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
import type { RateList } from '@/shared/money/list-rate'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { LastUsed } from '../logic/filled-by-name'
import { useFolded } from '../hooks/use-folded'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { gridEditStart, keepGridCell } from '../utils/grid-cell-edit'
import { selectCell } from '../utils/grid-selection'
import { finishEdit } from '../utils/keep-edited-field'
import { EnteredHead } from './entered-head'
import { EnteredRow } from './entered-row'
import { LastBought } from './last-bought'
import { TransferEnteredRow } from './transfer-entered-row'

interface EnteredGridProps {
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

export function EnteredGrid({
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
}: EnteredGridProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const swapped = useEntered((state) => state.swapped)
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
  // A swapped row keeps the key it had while it was new, so a cell being edited keeps what is typed.
  const firstKeys = new Map(Object.entries(swapped).map(([first, id]) => [id, first]))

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
          {onReceipt ? 'No lines on this receipt yet' : 'Nothing entered yet'}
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
      // A row that is not saved may name a wallet that was deleted since. Until another is chosen
      // it is read in the main currency.
      currency: wallets.find(({ id }) => id === row.walletId)?.currency ?? rates.main,
      rates,
      today,
      enteredDate: date,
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
      const start = gridEditStart(row, gridFields[selected.col]!, listsFor(row))
      useGrid.setState({ editing: action.text ?? start })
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
      await keepGridCell(row, field, end, listsFor(row))
      return
    }
    const action = gridKey({ row: selectedRow, col: selected!.col, editing: true }, key, size)
    if (action?.kind === 'keep') {
      selectCell(rows[action.to.row]!.id, action.to.col)
      await keepGridCell(row, field, end, listsFor(row))
    } else {
      useGrid.setState({ editing: undefined })
    }
  }

  return (
    <div className={cn('grid min-h-0 content-start', onReceipt && 'pt-3')}>
      <ScrollArea
        ref={watchWidth}
        // As high as the head, which would cover a cell that the keys scroll to.
        className="*:data-scroll-viewport:scroll-pt-12"
        contentClassName={cn(
          // Below the desktop width the table is wider than the pane, and its padding goes with it.
          'min-w-fit lg:@container lg:min-w-0',
          onReceipt ? 'px-3' : 'px-5',
        )}
      >
        <table
          role="grid"
          aria-label="Just entered"
          onKeyDown={onKeyDown}
          className="w-full min-w-[900px] text-left lg:min-w-0 lg:text-[13px]"
        >
          <EnteredHead columns={columns} folded={folded} />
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
              } satisfies Partial<ComponentProps<typeof EnteredRow>>
              const { transfer } = row
              return transfer ? (
                <TransferEnteredRow key={row.id} row={{ ...row, transfer }} {...props} />
              ) : (
                <EnteredRow
                  key={firstKeys.get(row.id) ?? row.id}
                  row={row}
                  look={row.categoryId ? looks.get(row.categoryId) : undefined}
                  {...props}
                />
              )
            })}
          </tbody>
        </table>
      </ScrollArea>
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
