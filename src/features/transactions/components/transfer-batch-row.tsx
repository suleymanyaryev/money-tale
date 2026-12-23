import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatAmount } from '@/shared/money/money'
import { rejectionKey, type GridRow } from '../logic/cell-value'
import { storedLook } from '../logic/column-looks'
import { signedAmount } from '@/shared/money/amount-text'
import { transferCells, transferCellText } from '../logic/transfer-cells'
import { walletsOf, type Transfer } from '../logic/transfer-details'
import { useGrid } from '../stores/grid'
import type { BatchRow } from './batch-row'
import { GridCell } from './grid-cell'

interface TransferBatchRowProps extends Omit<ComponentProps<typeof BatchRow>, 'look'> {
  row: GridRow & { transfer: Transfer }
}

/** The same columns as any row, with the two wallets over those from the item to Last. */
export function TransferBatchRow({
  row,
  columns,
  folded,
  first,
  lists,
  editorLists,
  onEnd,
  focusRef,
}: TransferBatchRowProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const { transfer } = row
  const { out, into, fee } = transfer
  const { from, to } = walletsOf(transfer, lists.wallets)
  const refused = Object.values(transferCells).some((cell) => rejected[rejectionKey(row.id, cell)])
  const beforeAmount = columns.findIndex(({ field }) => field === 'amount')
  return (
    <tr data-row={row.id} className="h-10 border-b border-edge">
      <td
        role="gridcell"
        // One more for Last.
        colSpan={beforeAmount + 1}
        title={`Transfer ${from.name} → ${to.name}`}
        className="border-r border-edge px-1 lg:max-w-0"
      >
        <span className="block truncate">
          <span className="font-semibold">Transfer</span>{' '}
          <span className="text-muted">
            {from.name} → {to.name}
          </span>
        </span>
      </td>
      {columns.slice(beforeAmount).map(({ field, col }) => {
        const cell = transferCells[field]
        if (!cell) {
          return <td key={field} role="gridcell" />
        }
        const isSelected = selected?.rowId === row.id && selected.col === col
        return (
          <GridCell
            key={field}
            row={row}
            field={field}
            col={col}
            folded={folded}
            tabbable={selected ? isSelected : first && field === 'amount'}
            selected={isSelected}
            editing={isSelected ? editing : undefined}
            rejection={rejected[rejectionKey(row.id, cell)]}
            text={transferCellText(transfer, cell, lists)}
            look={undefined}
            currency={from.currency}
            // As on a receipt, so More suggests no shop, and no event in a folded grid.
            lists={{ ...editorLists, onReceipt: true, folded: false }}
            proposal={undefined}
            onEnd={(end, key) => onEnd(field, end, key)}
            focusRef={focusRef}
          />
        )
      })}
      <td className={cn('px-1', storedLook)}>
        <span className="flex items-center justify-end gap-1.5 overflow-hidden whitespace-nowrap">
          {refused && (
            <span className="rounded-sm bg-danger-soft px-1 text-xs text-danger">not kept</span>
          )}
          <span className="min-w-0 py-0.5 text-right leading-4 tabular-nums">
            <span className="block truncate">{signedAmount(out.amount, from.currency)}</span>
            <span className="block truncate text-good">
              {signedAmount(into.amount, to.currency)}
            </span>
            {fee && (
              <span className="block truncate text-xs text-muted">
                fee {formatAmount(-fee.amount, from.currency)} {from.currency}
              </span>
            )}
          </span>
        </span>
      </td>
    </tr>
  )
}
