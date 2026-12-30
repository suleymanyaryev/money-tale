import { attempt } from '@/shared/undo/undo-actions'
import { neighbour } from '../logic/neighbour'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { forgetRefusals, leaveEntered } from './entered-actions'
import { chooseTransaction, unchooseTransaction } from './choose-transaction'
import { deleteRows } from './delete-rows'
import { savedIdOfNewRow, swapSavedRows } from './edit-cell'
import { focusListBox, listedIds, placeOfChosen, transactionOfRow } from './focus-list'
import { leaveSelectedRow } from './grid-selection'
import { unlessInProgress } from './in-progress'
import { dropProposedRow } from './proposal'

/** The same for the grid and the list. A new row that was not saved is only dropped. */
async function deleteWithUndo(id: string) {
  if (!Object.hasOwn(useEntered.getState().empty, id)) {
    await deleteUnlessInProgress(id)
    return
  }
  // The row may be saved by now, or be saved by a keep that is under way.
  const savedAs = await savedIdOfNewRow(id)
  if (!savedAs) {
    leaveEntered([id])
    return
  }
  // The screen may not show the saved row yet. Swapped, it is deleted like any other, and undo
  // brings it back to its place.
  swapSavedRows([{ id: savedAs }])
  await deleteUnlessInProgress(savedAs)
}

const deleteUnlessInProgress = (id: string) =>
  unlessInProgress([id], () => attempt('Could not delete the transaction', () => deleteSaved(id)))

async function deleteSaved(id: string) {
  const gone = await deleteRows([id])
  if (gone.has(useList.getState().chosen ?? '')) {
    unchooseTransaction()
  }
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
  if (openProposal(useScanQueue.getState())) {
    // Nothing of it is saved, so there is nothing to delete or to undo.
    dropProposedRow(selected.rowId)
    forgetRefusals([selected.rowId])
    return
  }
  void deleteWithUndo(selected.rowId)
}
