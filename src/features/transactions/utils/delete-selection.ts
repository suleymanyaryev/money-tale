import { deleteMany, restoreMany } from '@/db/many-transactions'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { neighbourOfGone } from '../logic/neighbour'
import { useBatch } from '../stores/batch'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { leaveBatch, returnToBatch } from './batch-actions'
import { chooseTransaction } from './choose-transaction'
import { listedIds } from './focus-list'
import { returnLine } from './receipt-actions'
import { unlessInProgress } from './in-progress'
import { leaveSelection } from './select-rows'

/** The row that the current one gives its place to when the selected ones go. */
function rowAfter(ids: string[]) {
  const { chosen } = useList.getState()
  const listed = listedIds()
  const staying = listed.filter((id) => !ids.includes(id))
  return chosen && listed.includes(chosen) ? neighbourOfGone(staying, listed, chosen, 1) : undefined
}

export async function deleteSelection() {
  const { ids } = useSelection.getState()
  await unlessInProgress(ids, () =>
    attempt('Could not delete the transactions', () => deleteWithUndo(ids)),
  )
}

async function deleteWithUndo(ids: string[]) {
  const { listNumber } = useSelection.getState()
  const next = rowAfter(ids)
  const deleted = await deleteMany(ids)
  const { transactions, transfers } = deleted
  const gone = new Set([
    ...transactions.map(({ row }) => row.id),
    ...transfers.flatMap(({ rows }) => rows.map(({ id }) => id)),
  ])
  const count = transactions.length + transfers.length
  const places = useBatch.getState().ids.flatMap((id, place) => (gone.has(id) ? { id, place } : []))
  leaveBatch([...gone])
  // The list may have become another one meanwhile, with a selection of its own.
  const isSameList = useSelection.getState().listNumber === listNumber
  if (gone.has(useList.getState().chosen ?? '')) {
    if (next && isSameList) {
      chooseTransaction(next)
    } else {
      useList.setState({ chosen: undefined })
    }
  }
  if (isSameList) {
    leaveSelection()
  }
  const openReceipt = transactions.find(({ receipt }) => receipt?.wasOpen)?.receipt
  showMessage(
    count === 1 ? 'Transaction deleted.' : `${count.toLocaleString('en-US')} transactions deleted.`,
    () =>
      undo(async () => {
        await returnLine(
          openReceipt,
          async () => (await restoreMany(deleted)) === openReceipt?.row.id,
        )
        for (const { id, place } of places) {
          returnToBatch(id, place)
        }
      }),
  )
}
