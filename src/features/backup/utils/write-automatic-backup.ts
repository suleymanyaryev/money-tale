import { readAutomaticBackupState, readTakenFolder } from '@/db/backup'
import { openProfileName } from '@/features/profiles'
import {
  deleteFromBackupFolder,
  listBackupFolder,
  writeToBackupFolder,
} from '@/shared/desktop/backup-folder'
import { tabProfile, type TabProfile } from '@/shared/profile/tab-profile'
import { isAutomaticBackupDue } from '../logic/backup-due'
import { backupFileName } from '../logic/backup-file'
import { oldBackups } from '../logic/old-backups'
import { useAutomaticFailure } from '../stores/automatic-failure'
import { saveBackup } from './back-up-now'
import { BackupFolderError, inProfileFolder } from './profile-folder'

let queueTail = Promise.resolve()

/** One at a time, so that a closing window also waits for a write that has begun. */
export function writeAutomaticBackup() {
  // Both read now, as the write may wait its turn and an exit takes them from the tab.
  const profile = tabProfile()
  const profileName = openProfileName()!
  queueTail = queueTail
    // Without a profile it writes nothing, and still waits for the writes before it.
    .then(() => profile && writeWhenDue(profile, profileName))
    // Passed on, it would keep the window from closing.
    .catch((error: unknown) => console.error('The automatic backup failed', error))
  return queueTail
}

async function writeWhenDue(profile: TabProfile, profileName: string) {
  const state = await readAutomaticBackupState()
  if (!isAutomaticBackupDue(state)) {
    return
  }
  const { chosenFolder } = state
  const taken = await readTakenFolder()
  let folder!: string
  await saveBackup(
    backupFileName,
    async (name, text) => {
      folder = await inProfileFolder(state, taken, profileName, (into) =>
        writeToBackupFolder(chosenFolder, into, name, text),
      ).catch((error: unknown) => {
        if (error instanceof BackupFolderError) {
          const failed = error.folder
          useAutomaticFailure.setState(({ folder: first = failed }) => ({ folder: first }))
        }
        throw error
      })
      return true
    },
    { kind: 'automatic', profile },
  )
  try {
    const old = oldBackups(await listBackupFolder(chosenFolder, folder))
    await Promise.all(old.map((name) => deleteFromBackupFolder(chosenFolder, folder, name)))
  } catch (error) {
    // The backup itself is written, so this is no failure of it.
    console.error('Could not delete old backups', error)
  }
}
