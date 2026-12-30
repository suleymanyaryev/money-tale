import { holdsNoData, restoreBackup } from '@/db/backup'
import type { Backup } from '@/shared/backup/backup'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { writeToDownloads } from '@/shared/desktop/write-to-downloads'
import { saveFile } from '@/shared/download/save-file'
import { openProtectedBackup } from '@/shared/password/protected-backup'
import { tabProfile } from '@/shared/profile/tab-profile'
import { dropUnsavedWork } from '@/shared/profile/unsaved-work'
import { attempt } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { safetyCopyName } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { saveBackup } from './back-up-now'
import { askToRestore, checkText } from './choose-backup'

// Another tab of the profile still holds rows and fields of the data before, and crashes on a wallet
// that is gone. The message is the id of the profile.
const restores = new BroadcastChannel('money-tale-restore')
restores.addEventListener('message', ({ data }) => {
  if (data !== tabProfile()?.id) {
    return
  }
  dropUnsavedWork()
  location.reload()
})

export function cancelRestore() {
  if (!useRestore.getState().restoring) {
    useRestore.setState({ waiting: undefined })
  }
}

export async function answerPassword(password: string) {
  const { waiting } = useRestore.getState()
  if (!waiting || waiting.check) {
    return true
  }
  const text = await openProtectedBackup(waiting.protectedBackup, password)
  // Not for a dialog that was cancelled in the meantime.
  if (text !== undefined && useRestore.getState().waiting === waiting) {
    askToRestore({ check: checkText(text), savesCopy: waiting.savesCopy })
  }
  return text !== undefined
}

/** The dialog stays until it is done, so that nothing is entered in the meantime. */
export async function confirmRestore(backup: Backup, onRestored: () => void) {
  if (useRestore.getState().restoring) {
    return
  }
  useRestore.setState({ restoring: true })
  await attempt('Could not restore. Nothing was changed', async () => {
    // Read before anything is awaited, as an exit meanwhile clears what the tab holds.
    const { id } = tabProfile()!
    const savesCopy = !(await holdsNoData())
    if (savesCopy) {
      await saveBackup(safetyCopyName, saveSafetyCopy)
    }
    await restoreBackup(backup)
    restores.postMessage(id)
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
