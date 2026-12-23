import { changeTransfer } from '@/db/transfers'
import { rejectionKey, type CellEnd } from '../logic/cell-value'
import { transferRow } from '../logic/grid-rows'
import { readTransferCell, transferCellText, type TransferCell } from '../logic/transfer-cells'
import {
  typedAs,
  walletsOf,
  type Transfer,
  type TransferFieldChange,
} from '../logic/transfer-details'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { createTypedName, forgetRejected, keepOrReject, reject } from './edit-cell'
import { offerRate } from './offer-rate'

type Lists = Parameters<typeof readTransferCell>[3] & Parameters<typeof transferCellText>[2]

const rejectedIn = ({ out }: Transfer, cell: TransferCell) =>
  useGrid.getState().rejected[rejectionKey(out.id, cell)]

export const transferEditStart = (transfer: Transfer, cell: TransferCell, lists: Lists) =>
  rejectedIn(transfer, cell)?.text ?? transferCellText(transfer, cell, lists)

export function editTransfer(transfer: Transfer, cell: TransferCell, end: CellEnd, lists: Lists) {
  const kept = keepTransfer(transfer, cell, end, lists)
  // The change of a transfer has other fields than that of a row, and nobody reads more than whether it was kept.
  const change = kept.then((isKept) => (isKept ? {} : undefined))
  useGrid.setState({ keeping: { row: transferRow(transfer), change } })
  return change
}

async function keepTransfer(
  transfer: Transfer,
  cell: TransferCell,
  { text, create }: CellEnd,
  lists: Lists,
) {
  if (text === transferCellText(transfer, cell, lists) && !rejectedIn(transfer, cell)) {
    return true
  }
  const { id } = transfer.out
  let readFrom = lists
  if (create && cell !== 'more') {
    const created = await createTypedName(typedAs[cell], text, create, lists)
    if ('refusal' in created) {
      reject(id, cell, text, created.refusal)
      return false
    }
    readFrom = { ...lists, ...created }
  }
  const reading = readTransferCell(transfer, cell, text, readFrom)
  if (!reading.ok) {
    reject(id, cell, text, reading.reason)
    return false
  }
  const { change } = reading
  const isKept = await keepOrReject(
    id,
    cell,
    () => text,
    () => save(transfer, change, lists),
  )
  if (isKept) {
    forgetReplaced(id, cell, change)
  }
  return isKept
}

async function save(transfer: Transfer, change: TransferFieldChange, lists: Lists) {
  const { from, to } = walletsOf(transfer, lists.wallets)
  if (change.fee === null && useList.getState().chosen === transfer.fee?.id) {
    // The details were opened from the fee that is about to go.
    useList.setState({ chosen: transfer.out.id })
  }
  const { out, into } = await changeTransfer(transfer.out.transferId!, change)
  const { amountOut = -transfer.out.amount, amountIn = transfer.into.amount } = change
  if (amountOut !== -transfer.out.amount || amountIn !== transfer.into.amount) {
    offerRate(
      {
        date: out.date,
        out: { currency: from.currency, amount: -out.amount },
        into: { currency: to.currency, amount: into.amount },
      },
      lists.rates,
    )
  }
}

const heldByMore = ['to', 'amount in', 'fee', 'date'] as const

/** The More cell and the details show the same values, so what one had refused no longer hides the other's. */
function forgetReplaced(id: string, cell: TransferCell, change: TransferFieldChange) {
  if (cell === 'more') {
    for (const field of heldByMore) {
      forgetRejected(id, field)
    }
    if (change.note !== undefined) {
      forgetRejected(id, 'note')
    }
  } else if (
    heldByMore.some((field) => field === cell) ||
    (cell === 'note' && useGrid.getState().folded)
  ) {
    forgetRejected(id, 'more')
  }
}
