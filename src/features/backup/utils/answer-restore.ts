import { holdsNoData, restoreBackup } from '@/db/backup'
import type { Backup } from '@/shared/backup/backup'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { writeToDownloads } from '@/shared/desktop/write-to-downloads'
import { saveFile } from '@/shared/download/save-file'
import { attempt } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { safetyCopyName } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { saveBackup } from './back-up-now'

// Another tab still holds rows and fields of the data before, and crashes on a wallet that is gone.
const restores = new BroadcastChannel('money-tale-restore')
restores.addEventListener('message', () => location.reload())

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
    const savesCopy = !(await holdsNoData())
    if (savesCopy) {
      await saveBackup(safetyCopyName, saveSafetyCopy)
    }
    await restoreBackup(backup)
    restores.postMessage(null)
    // It takes the place of an Undo too, as what that would undo is gone.
    showMessage(
      savesCopy && isDesktopApp
        ? 'Backup restored. The data from before is in Downloads.'
        : 'Backup restored.',
    )
    onRestored()
  })
  useRestore.setState({ waiting: undefined, restoring: false })
}

async function saveSafetyCopy(name: string, text: string, type: string) {
  if (!isDesktopApp) {
    return saveFile(name, text, type)
  }
  // Cancel in a save window would leave the restore with no way back.
  await writeToDownloads(name, text)
  return true
}
