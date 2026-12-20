import { IntegrityError } from '@/db/integrity'
import { deleteRate, restoreRate } from '@/db/rates'
import { showMessage } from '@/shared/undo/undo-store'

export async function deleteRateWithUndo(id: string) {
  let row
  try {
    row = await deleteRate(id)
  } catch (error) {
    console.error('Could not delete the rate', error)
    showMessage('Could not delete the rate.')
    return
  }
  showMessage('Rate deleted.', async () => {
    try {
      await restoreRate(row)
    } catch (error) {
      if (!(error instanceof IntegrityError)) {
        throw error
      }
      showMessage(`Not undone. ${error.message}.`)
    }
  })
}
