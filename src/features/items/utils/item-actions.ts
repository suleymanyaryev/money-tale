import { deleteItem, mergeItem, restoreItem } from '@/db/items'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenItem } from '../stores/chosen-item'
import { chooseItem } from './choose-item'

export const deleteWithUndo = (id: string) =>
  attempt('Could not delete the item', async () => {
    const row = await deleteItem(id)
    if (useChosenItem.getState().chosen === id) {
      chooseItem(undefined)
    }
    showMessage('Item deleted.', () => undo(() => restoreItem(row)))
  })

export const mergeWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the item', async () => {
    const { row, move } = await mergeItem(mergedId, keepId)
    chooseItem(keepId)
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreItem(row, move)),
    )
  })
