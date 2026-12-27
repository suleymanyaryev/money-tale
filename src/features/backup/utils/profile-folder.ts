import { isInBackupFolder } from '@/shared/desktop/backup-folder'
import { folderBase, ownFolder, type TakenFolder } from '../logic/profile-folder'

/** The one the profile took for this name and chosen folder, or else the first name that is free. */
export async function profileFolder(
  taken: string | undefined,
  chosenFolder: string | undefined,
  profileName: string,
) {
  const stored = taken === undefined ? undefined : (JSON.parse(taken) as TakenFolder)
  const own = ownFolder(stored, chosenFolder, profileName)
  if (own !== undefined) {
    return own
  }
  const base = folderBase(profileName)
  let folder = base
  let number = 1
  // Taken, it may hold the backups of another profile, or of data that is gone.
  while (await isInBackupFolder(chosenFolder, folder)) {
    number += 1
    folder = `${base} ${number}`
  }
  return folder
}
