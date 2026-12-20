import { IntegrityError } from '@/db/integrity'
import {
  archiveCategory,
  bringCategoryBack,
  deleteCategory,
  mergeCategory,
  restoreCategory,
  unarchiveCategories,
} from '@/db/categories'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenCategory } from '../stores/chosen-category'
import { useMergeSelect } from '../stores/merge-select'

/** Says what went wrong in the shared message, so the pane and the palette report alike. */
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

async function undoRemoval(row: Awaited<ReturnType<typeof deleteCategory>>) {
  try {
    await restoreCategory(row)
  } catch (error) {
    if (!(error instanceof IntegrityError)) {
      throw error
    }
    showMessage(`Not undone. ${error.message}`)
  }
}

export const deleteWithUndo = (id: string) =>
  attempt('Could not delete the category', async () => {
    const row = await deleteCategory(id)
    if (useChosenCategory.getState().chosen === id) {
      useChosenCategory.setState({ chosen: undefined })
    }
    showMessage('Category deleted.', () => undoRemoval(row))
  })

export const mergeWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the category', async () => {
    const row = await mergeCategory(mergedId, keepId)
    useChosenCategory.setState({ chosen: keepId })
    useMergeSelect.setState({ categoryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () => undoRemoval(row))
  })

export const archiveWithUndo = (id: string) =>
  attempt('Could not archive the category', async () => {
    const changed = await archiveCategory(id)
    showMessage('Category archived.', () => unarchiveCategories(changed))
  })

export const bringBack = (id: string) =>
  attempt('Could not bring the category back', async () => {
    await bringCategoryBack(id)
    showMessage('Category brought back.')
  })
