import { deleteShop, mergeShop, restoreShop } from '@/db/shops'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'

export const deleteShopWithUndo = (id: string) =>
  attempt('Could not delete the shop', async () => {
    const row = await deleteShop(id)
    if (useChosenEntry.getState().chosen === id) {
      useChosenEntry.setState({ chosen: undefined })
    }
    showMessage('Shop deleted.', () => undo(() => restoreShop(row)))
  })

export const mergeShopWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the shop', async () => {
    const { row, movedIds } = await mergeShop(mergedId, keepId)
    useChosenEntry.setState({ chosen: keepId })
    useMergeSelect.setState({ entryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreShop(row, movedIds)),
    )
  })
