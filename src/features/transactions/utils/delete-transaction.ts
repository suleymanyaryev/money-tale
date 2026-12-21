import { deleteTransaction, restoreTransaction } from '@/db/transactions'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { rejectionKey } from '../logic/cell-value'
import { neighbour } from '../logic/neighbour'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { chooseTransaction } from './choose-transaction'
import { focusListBox, listedIds } from './focus-list'
import { focusDateField, selectCell } from './grid-selection'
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

  await attempt('Could not delete the transaction', async () => {
    const row = await deleteTransaction(id)
    const place = useBatch.getState().ids.indexOf(id)
    leaveBatch(id)
    if (useList.getState().chosen === id) {
      useList.setState({ chosen: undefined })
    }
    showMessage('Transaction deleted.', () =>
      undo(async () => {
        await restoreTransaction(row)
        if (place !== -1) {
          useBatch.setState(({ ids }) => ({
            ids: ids.toSpliced(Math.min(place, ids.length), 0, id),
          }))
        }
      }),
    )
  })
}

// Both move the cursor off the row first, so the keys keep working once it is gone.

export function deleteChosen(id: string) {
  const ids = listedIds()
  if (ids.includes(id)) {
    const after = neighbour(ids, id, 1)
    const target = after === id ? neighbour(ids, id, -1)! : after!
    if (target === id) {
      focusListBox()
    } else {
      chooseTransaction(target)
    }
  }
  void deleteWithUndo(id)
}

export function deleteSelectedRow() {
  const { selected } = useGrid.getState()
  const { ids } = useBatch.getState()
  if (!selected) {
    return
  }
  const at = ids.indexOf(selected.rowId)
  const next = ids[at + 1] ?? ids[at - 1]
  if (next) {
    selectCell(next, selected.col)
  } else {
    focusDateField()
  }
  void deleteWithUndo(selected.rowId)
}
