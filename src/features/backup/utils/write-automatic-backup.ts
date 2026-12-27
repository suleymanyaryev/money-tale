import { readAutomaticBackupState, readTakenFolder, saveTakenFolder } from '@/db/backup'
import { openProfileName } from '@/features/profiles'
import {
  backupFolderText,
  deleteFromBackupFolder,
  listBackupFolder,
  makeProfileFolder,
  writeToBackupFolder,
} from '@/shared/desktop/backup-folder'
import { isAutomaticBackupDue } from '../logic/backup-due'
import { backupFileName } from '../logic/backup-file'
import { oldBackups } from '../logic/old-backups'
import { folderBase, type TakenFolder } from '../logic/profile-folder'
import { useAutomaticFailure } from '../stores/automatic-failure'
import { saveBackup } from './back-up-now'
import { profileFolder } from './profile-folder'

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
  // Read before anything is awaited, as an exit meanwhile takes the profile from the tab.
  const profileName = openProfileName()!
  const state = await readAutomaticBackupState()
  if (!isAutomaticBackupDue(state)) {
    return
  }
  const { chosenFolder, lastAutomaticBackupAt } = state
  const taken = await readTakenFolder()
  let folder = folderBase(profileName)
  const report = (error: unknown): never => {
    const failed = backupFolderText(chosenFolder, folder)
    useAutomaticFailure.setState(({ folder: first = failed }) => ({ folder: first }))
    throw error
  }
  await saveBackup(
    backupFileName,
    async (name, text) => {
      folder = await profileFolder(taken, chosenFolder, profileName).catch(report)
      // Any other missing folder may be on a disk that is not connected, so it is not made again.
      const makeBackupFolder = chosenFolder === undefined && lastAutomaticBackupAt === undefined
      await makeProfileFolder(chosenFolder, folder, { makeBackupFolder }).catch(report)
      // Kept before the write, so that writes that fail do not take one more folder each.
      await saveTakenFolder(
        JSON.stringify({ chosenFolder, profileName, folder } satisfies TakenFolder),
      )
      await writeToBackupFolder(chosenFolder, folder, name, text).catch(report)
      return true
    },
    'automatic',
  )
  try {
    const old = oldBackups(await listBackupFolder(chosenFolder, folder))
    await Promise.all(old.map((name) => deleteFromBackupFolder(chosenFolder, folder, name)))
  } catch (error) {
    // The backup itself is written, so this is no failure of it.
    console.error('Could not delete old backups', error)
  }
}
