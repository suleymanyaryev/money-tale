import { deleteTransaction, restoreTransaction } from '@/db/transactions'
import { deleteTransfer, restoreTransfer, transferIdOf } from '@/db/transfers'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { neighbour } from '../logic/neighbour'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { leaveBatch, returnToBatch } from './batch-actions'
import { chooseTransaction } from './choose-transaction'
import { setReceiptUnfolded } from './fold-receipt'
import { focusListBox, listedIds, placeOfChosen, transactionOfRow } from './focus-list'
import { leaveSelectedRow } from './grid-selection'
import { unlessInProgress } from './in-progress'
import { returnLine } from './receipt-actions'

async function removeOrdinary(id: string) {
  const deleted = await deleteTransaction(id)
  return {
    gone: [id],
    message: 'Transaction deleted.',
    restore: async () => {
      await returnLine(deleted.receipt, () => restoreTransaction(deleted))
      if (deleted.row.receipt_id) {
        setReceiptUnfolded(deleted.row.receipt_id, true)
      }
    },
  }
}

async function removeTransfer(transferId: string) {
  const deleted = await deleteTransfer(transferId)
  return {
    gone: deleted.rows.map(({ id }) => id),
    message: 'Transfer deleted.',
    restore: () => restoreTransfer(deleted),
  }
}

/** The same for the grid and the list. An empty row is only dropped. */
async function deleteWithUndo(id: string) {
  if (Object.hasOwn(useBatch.getState().empty, id)) {
    leaveBatch([id])
    return
  }

  await unlessInProgress([id], () =>
    attempt('Could not delete the transaction', () => deleteSaved(id)),
  )
}

async function deleteSaved(id: string) {
  // Not from the screen's rows, which may not have caught up with a quick key.
  const transferId = await transferIdOf(id)
  const { gone, message, restore } = transferId
    ? await removeTransfer(transferId)
    : await removeOrdinary(id)
  // The list may have the other half of a transfer than the grid.
  const { ids } = useBatch.getState()
  const place = ids.findIndex((entered) => gone.includes(entered))
  const rowId = ids[place] ?? id
  leaveBatch(gone)
  if (gone.includes(useList.getState().chosen ?? '')) {
    useList.setState({ chosen: undefined })
  }
  showMessage(message, () =>
    undo(async () => {
      await restore()
      returnToBatch(rowId, place)
    }),
  )
}

// Both move the cursor off the row first, so the keys keep working once it is gone.

/** The chosen transaction, or one whose row has the keyboard. */
export function deleteCurrent(id: string) {
  const ids = listedIds()
  const { ownRow, next } = placeOfChosen()
  const rowId = ids.includes(id) ? id : ownRow
  if (rowId) {
    goToNeighbour(ids, rowId)
  } else {
    goToRow(next)
  }
  void deleteWithUndo(id)
}

function goToNeighbour(ids: string[], id: string) {
  const after = neighbour(ids, id, 1)
  const target = after === id ? neighbour(ids, id, -1)! : after!
  if (target === id) {
    focusListBox()
  } else {
    chooseTransaction(target)
  }
}

function goToRow(row: HTMLElement | undefined) {
  const id = row && transactionOfRow(row)
  if (id) {
    chooseTransaction(id)
  } else if (row) {
    row.focus()
  } else {
    focusListBox()
  }
}

export function deleteSelectedRow() {
  const { selected } = useGrid.getState()
  if (!selected) {
    return
  }
  leaveSelectedRow(selected)
  void deleteWithUndo(selected.rowId)
}
