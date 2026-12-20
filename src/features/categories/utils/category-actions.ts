import { archiveCategory, bringCategoryBack, unarchiveCategories } from '@/db/categories'
import { IntegrityError } from '@/db/integrity'
import { showMessage } from '@/shared/undo/undo-store'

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
