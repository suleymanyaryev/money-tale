import { readAutomaticBackupState } from '@/db/backup'
import {
  backupFolderText,
  deleteFromBackupFolder,
  listBackupFolder,
  writeToBackupFolder,
} from '@/shared/desktop/backup-folder'
import { isAutomaticBackupDue } from '../logic/backup-due'
import { backupFileName } from '../logic/backup-file'
import { oldBackups } from '../logic/old-backups'
import { useAutomaticFailure } from '../stores/automatic-failure'
import { saveBackup } from './back-up-now'

let queueTail = Promise.resolve()

/** One at a time, so that a closing window also waits for a write that has begun. */
export function writeAutomaticBackup() {
  queueTail = queueTail
    .then(writeWhenDue)
    // Passed on, it would keep the window from closing.
    .catch((error: unknown) => console.error('The automatic backup failed', error))
  return queueTail
}

async function writeWhenDue() {
  const state = await readAutomaticBackupState()
  if (!isAutomaticBackupDue(state)) {
    return
  }
  const { chosenFolder, lastAutomaticBackupAt } = state
  // Any other missing folder may be on a disk that is not connected, so it is not made again.
  const makeFolder = chosenFolder === undefined && lastAutomaticBackupAt === undefined
  await saveBackup(
    backupFileName,
    async (name, text) => {
      try {
        await writeToBackupFolder(chosenFolder, name, text, { makeFolder })
      } catch (error) {
        const failed = backupFolderText(chosenFolder)
        useAutomaticFailure.setState(({ folder = failed }) => ({ folder }))
        throw error
      }
      return true
    },
    'automatic',
  )
  try {
    const old = oldBackups(await listBackupFolder(chosenFolder))
    await Promise.all(old.map((name) => deleteFromBackupFolder(chosenFolder, name)))
  } catch (error) {
    // The backup itself is written, so this is no failure of it.
    console.error('Could not delete old backups', error)
  }
}
