import { deleteMany, restoreMany } from '@/db/many-transactions'
import { countText } from '@/shared/lib/count-text'
import { undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useEntered } from '../stores/entered'
import { leaveEntered, returnToEntered } from './entered-actions'
import { setReceiptUnfolded } from './fold-receipt'
import { returnLine } from './receipt-actions'

/** A transfer goes whole, so the ids it gives back may be more than the ids it was given. */
export async function deleteRows(ids: string[], onUndone?: () => void) {
  const deleted = await deleteMany(ids)
  const { transactions, transfers } = deleted
  const gone = new Set([
    ...transactions.map(({ row }) => row.id),
    ...transfers.flatMap(({ rows }) => rows.map(({ id }) => id)),
  ])
  const places = useEntered
    .getState()
    .ids.flatMap((id, place) => (gone.has(id) ? { id, place } : []))
  leaveEntered([...gone])
  const openReceipt = transactions.find(({ receipt }) => receipt?.wasOpen)?.receipt
  showMessage(deletedMessage(transactions.length, transfers.length), () =>
    undo(async () => {
      await returnLine(
        openReceipt,
        async () => (await restoreMany(deleted)) === openReceipt?.row.id,
      )
      for (const { row } of transactions) {
        if (row.receipt_id) {
          setReceiptUnfolded(row.receipt_id, true)
        }
      }
      for (const { id, place } of places) {
        returnToEntered(id, place)
      }
      onUndone?.()
    }),
  )
  return gone
}

function deletedMessage(transactions: number, transfers: number) {
  const count = transactions + transfers
  if (count > 1) {
    return `${countText(count)} transactions deleted.`
  }
  return transfers === 1 ? 'Transfer deleted.' : 'Transaction deleted.'
}
