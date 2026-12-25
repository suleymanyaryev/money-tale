import type { ComponentProps } from 'react'
import { rejectionKey, type GridRow } from '../logic/cell-value'
import { signedAmount } from '@/shared/money/amount-text'
import { transferCells, transferCellText } from '../logic/transfer-cells'
import { walletsOf, type Transfer } from '../logic/transfer-details'
import { useGrid } from '../stores/grid'
import type { EnteredRow } from './entered-row'
import { GridCell } from './grid-cell'
import { RowMarks } from './row-marks'

interface TransferEnteredRowProps extends Omit<ComponentProps<typeof EnteredRow>, 'look'> {
  row: GridRow & { transfer: Transfer }
}

/** The same columns as any row, with the two wallets over those before the amount. */
export function TransferEnteredRow({
  row,
  columns,
  folded,
  first,
  lists,
  editorLists,
  onEnd,
  focusRef,
}: TransferEnteredRowProps) {
  const selected = useGrid((state) => state.selected)
  const editing = useGrid((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const { transfer } = row
  const { from, to, isExchange } = walletsOf(transfer, lists.wallets)
  const refused = Object.values(transferCells).some((cell) => rejected[rejectionKey(row.id, cell)])
  const beforeAmount = columns.findIndex(({ field }) => field === 'amount')
  return (
    <tr data-row={row.id} className="h-10 border-b border-edge">
      <td
        role="gridcell"
        colSpan={beforeAmount}
        title={`Transfer ${from.name} → ${to.name}`}
        className="border-r border-edge px-1 lg:max-w-0"
      >
        <span className="block truncate leading-4 font-semibold">Transfer</span>{' '}
        <span className="block truncate text-xs leading-4 text-muted">
          {from.name} → {to.name}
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
            below={
              field === 'amount' && isExchange
                ? signedAmount(transfer.into.amount, to.currency)
                : undefined
            }
            look={undefined}
            currency={from.currency}
            lists={{ ...editorLists, onlyWalletInMore: true }}
            proposal={undefined}
            onEnd={(end, key) => onEnd(field, end, key)}
            focusRef={focusRef}
          />
        )
      })}
      <RowMarks row={row} refused={refused} />
    </tr>
  )
}
