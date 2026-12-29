import { attempt } from '@/shared/undo/undo-actions'
import { neighbourOfGone } from '../logic/neighbour'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { chooseTransaction, unchooseTransaction } from './choose-transaction'
import { deleteRows } from './delete-rows'
import { listedIds } from './focus-list'
import { unlessInProgress } from './in-progress'
import { bringSelectionBack, leaveSelection } from './select-rows'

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
    attempt('Could not delete the transactions', () => deleteSelected(ids)),
  )
}

async function deleteSelected(ids: string[]) {
  const { listNumber } = useSelection.getState()
  const next = rowAfter(ids)
  const gone = await deleteRows(ids, () => {
    if (useSelection.getState().listNumber === listNumber) {
      bringSelectionBack(ids, ids)
    }
  })
  // The list may have become another one meanwhile, with a selection of its own.
  const isSameList = useSelection.getState().listNumber === listNumber
  if (gone.has(useList.getState().chosen ?? '')) {
    if (next && isSameList) {
      chooseTransaction(next)
    } else {
      unchooseTransaction()
    }
  }
  if (isSameList) {
    leaveSelection()
  }
}
