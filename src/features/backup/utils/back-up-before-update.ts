import { holdsNoData, readAutomaticBackupState, readTakenFolder } from '@/db/backup'
import { openProfileName } from '@/features/profiles'
import {
  deleteFromBackupFolder,
  listBackupFolder,
  writeToBackupFolder,
} from '@/shared/desktop/backup-folder'
import { tabProfile } from '@/shared/profile/tab-profile'
import { beforeUpdateFileName, oldBeforeUpdateBackups } from '../logic/backup-file'
import { saveBackup } from './back-up-now'
import { inProfileFolder } from './profile-folder'

/**
 * Saves the open profile as it is into the folder of its automatic backups. Opening the database
 * runs it before this version changes the stored data, and changes nothing when it fails.
 */
export async function backUpBeforeUpdate(appVersion = __APP_VERSION__) {
  // An empty profile has nothing to lose.
  if (await holdsNoData()) {
    return
  }
  const profile = tabProfile()
  const profileName = openProfileName()!
  const state = await readAutomaticBackupState()
  const taken = await readTakenFolder()
  const { chosenFolder } = state
  let folder!: string
  await saveBackup(
    () => beforeUpdateFileName(appVersion),
    async (name, text) => {
      folder = await inProfileFolder(state, taken, profileName, async (into) => {
        // A change that failed after its backup left the data as it was, so the first file holds it.
        const names = await listBackupFolder(chosenFolder, into)
        if (!names.includes(name)) {
          await writeToBackupFolder(chosenFolder, into, name, text)
        }
      })
      return true
    },
    { kind: 'before-update', profile },
  )
  try {
    const old = oldBeforeUpdateBackups(await listBackupFolder(chosenFolder, folder))
    await Promise.all(old.map((name) => deleteFromBackupFolder(chosenFolder, folder, name)))
  } catch (error) {
    // The backup itself is written, so this is no failure of it.
    console.error('Could not delete old backups from before an update', error)
  }
}
