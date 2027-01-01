import { saveTakenFolder } from '@/db/backup'
import {
  backupFolderText,
  isInBackupFolder,
  makeProfileFolder,
} from '@/shared/desktop/backup-folder'
import { folderBase, ownFolder, type TakenFolder } from '../logic/profile-folder'

/** A folder of a profile's backups that could not be written, as the user reads it. */
export class BackupFolderError extends Error {
  override name = 'BackupFolderError'
  constructor(
    readonly folder: string,
    cause: unknown,
  ) {
    super(`Could not write to ${folder}.`, { cause })
  }
}

interface FolderState {
  chosenFolder: string | undefined
  lastAutomaticBackupAt: string | undefined
}

/**
 * Writes into the folder of the profile's automatic backups, which it takes and makes first, and
 * returns that folder.
 */
export async function inProfileFolder(
  { chosenFolder, lastAutomaticBackupAt }: FolderState,
  taken: string | undefined,
  profileName: string,
  write: (folder: string) => Promise<void>,
) {
  let folder = folderBase(profileName)
  const fail = (error: unknown): never => {
    throw new BackupFolderError(backupFolderText(chosenFolder, folder), error)
  }
  folder = await profileFolder(taken, chosenFolder, profileName).catch(fail)
  // Any other missing folder may be on a disk that is not connected, so it is not made again.
  const makeBackupFolder = chosenFolder === undefined && lastAutomaticBackupAt === undefined
  await makeProfileFolder(chosenFolder, folder, { makeBackupFolder }).catch(fail)
  // Kept before the write, so that writes that fail do not take one more folder each.
  await saveTakenFolder(JSON.stringify({ chosenFolder, profileName, folder } satisfies TakenFolder))
  await write(folder).catch(fail)
  return folder
}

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
