import {
  archiveCategory,
  bringCategoryBack,
  deleteCategory,
  mergeCategory,
  restoreCategory,
  unarchiveCategories,
} from '@/db/categories'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenCategory } from '../stores/chosen-category'
import { useMergeSelect } from '../stores/merge-select'

export const deleteWithUndo = (id: string) =>
  attempt('Could not delete the category', async () => {
    const row = await deleteCategory(id)
    if (useChosenCategory.getState().chosen === id) {
      useChosenCategory.setState({ chosen: undefined })
    }
    showMessage('Category deleted.', () => undo(() => restoreCategory(row)))
  })

export const mergeWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the category', async () => {
    const { row, movedIds } = await mergeCategory(mergedId, keepId)
    useChosenCategory.setState({ chosen: keepId })
    useMergeSelect.setState({ categoryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreCategory(row, movedIds)),
    )
  })

export const archiveWithUndo = (id: string) =>
  attempt('Could not archive the category', async () => {
    const changed = await archiveCategory(id)
    showMessage('Category archived.', () => undo(() => unarchiveCategories(changed)))
  })

export const bringBack = (id: string) =>
  attempt('Could not bring the category back', async () => {
    await bringCategoryBack(id)
    showMessage('Category brought back.')
  })
