import { IntegrityError } from '@/db/integrity'
import { deleteItem, mergeItem, restoreItem } from '@/db/items'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenItem } from '../stores/chosen-item'
import { useMergeSelect } from '../stores/merge-select'

async function attempt(failure: string, work: () => Promise<void>) {
  try {
    await work()
  } catch (error) {
    if (error instanceof IntegrityError) {
      showMessage(error.message)
    } else {
      console.error(failure, error)
      showMessage(`${failure}.`)
    }
  }
}

async function undo(work: () => Promise<void>) {
  try {
    await work()
  } catch (error) {
    if (!(error instanceof IntegrityError)) {
      throw error
    }
    showMessage(`Not undone. ${error.message}`)
  }
}

export const deleteWithUndo = (id: string) =>
  attempt('Could not delete the item', async () => {
    const row = await deleteItem(id)
    if (useChosenItem.getState().chosen === id) {
      useChosenItem.setState({ chosen: undefined })
    }
    showMessage('Item deleted.', () => undo(() => restoreItem(row)))
  })

export const mergeWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the item', async () => {
    const { row, movedIds } = await mergeItem(mergedId, keepId)
    useChosenItem.setState({ chosen: keepId })
    useMergeSelect.setState({ itemId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreItem(row, movedIds)),
    )
  })
