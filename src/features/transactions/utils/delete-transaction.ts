import { IntegrityError } from '@/db/integrity'
import { deleteTransaction, restoreTransaction } from '@/db/transactions'
import { showMessage } from '@/shared/undo/undo-store'
import { rejectionKey } from '../logic/cell-value'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { withoutKey } from './without-key'

function leaveBatch(id: string) {
  useBatch.setState(({ ids, empty }) => ({
    ids: ids.filter((found) => found !== id),
    empty: withoutKey(empty, id),
  }))
  useGrid.setState(({ rejected }) => ({
    rejected: Object.fromEntries(
      Object.entries(rejected).filter(([key]) => !key.startsWith(rejectionKey(id, ''))),
    ),
  }))
}

/** The same for the grid and the list. An empty row is only dropped. */
export async function deleteWithUndo(id: string) {
  if (Object.hasOwn(useBatch.getState().empty, id)) {
    leaveBatch(id)
    return
  }

  try {
    const row = await deleteTransaction(id)
    const place = useBatch.getState().ids.indexOf(id)
    leaveBatch(id)
    if (useList.getState().chosen === id) {
      useList.setState({ chosen: undefined })
    }
    showMessage('Transaction deleted.', async () => {
      try {
        await restoreTransaction(row)
      } catch (error) {
        if (!(error instanceof IntegrityError)) {
          throw error
        }
        showMessage(`Not undone. ${error.message}`)
        return
      }
      if (place !== -1) {
        useBatch.setState(({ ids }) => ({ ids: ids.toSpliced(Math.min(place, ids.length), 0, id) }))
      }
    })
  } catch (error) {
    if (error instanceof IntegrityError) {
      showMessage(error.message)
    } else {
      console.error('Could not delete the transaction', error)
      showMessage('Could not delete the transaction.')
    }
  }
}
