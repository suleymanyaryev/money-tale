import { holdsNoData, restoreBackup } from '@/db/backup'
import type { Backup } from '@/shared/backup/backup'
import { attempt } from '@/shared/undo/undo-actions'
import { useUndoStore } from '@/shared/undo/undo-store'
import { safetyCopyName } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { downloadBackup } from './back-up-now'

export function cancelRestore() {
  if (!useRestore.getState().restoring) {
    useRestore.setState({ waiting: undefined })
  }
}

/** The dialog stays until it is done, so that nothing is entered in the meantime. */
export async function confirmRestore(backup: Backup, onRestored: () => void) {
  if (useRestore.getState().restoring) {
    return
  }
  useRestore.setState({ restoring: true })
  await attempt('Could not restore. Nothing was changed', async () => {
    if (!(await holdsNoData())) {
      await downloadBackup(safetyCopyName)
    }
    await restoreBackup(backup)
    // What it would undo is gone.
    useUndoStore.setState({ message: undefined })
    onRestored()
  })
  useRestore.setState({ waiting: undefined, restoring: false })
}
