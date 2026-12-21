import { deleteRate, restoreRate } from '@/db/rates'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'

export const deleteRateWithUndo = (id: string) =>
  attempt('Could not delete the rate', async () => {
    const row = await deleteRate(id)
    showMessage('Rate deleted.', () => undo(() => restoreRate(row)))
  })
