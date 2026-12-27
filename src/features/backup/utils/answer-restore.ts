import { holdsNoData, restoreBackup } from '@/db/backup'
import type { Backup } from '@/shared/backup/backup'
import { tabProfile } from '@/shared/profile/tab-profile'
import { attempt } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { safetyCopyName } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { downloadBackup } from './back-up-now'

// Another tab of the profile still holds rows and fields of the data before, and crashes on a wallet
// that is gone. The message is the id of the profile.
const restores = new BroadcastChannel('money-tale-restore')
restores.addEventListener('message', ({ data }) => {
  if (data === tabProfile()?.id) {
    location.reload()
  }
})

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
    restores.postMessage(tabProfile()!.id)
    // It takes the place of an Undo too, as what that would undo is gone.
    showMessage('Backup restored.')
    onRestored()
  })
  useRestore.setState({ waiting: undefined, restoring: false })
}
