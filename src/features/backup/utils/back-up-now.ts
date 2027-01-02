import {
  noteChange,
  saveLastAutomaticBackup,
  saveLastBackup,
  takeBackupData,
  type BackupKind,
} from '@/db/backup'
import { calendarDate } from '@/shared/date/calendar-date'
import { saveFile } from '@/shared/download/save-file'
import { protectBackup } from '@/shared/password/protected-backup'
import { tabProfile, type TabProfile } from '@/shared/profile/tab-profile'
import { attempt } from '@/shared/undo/undo-actions'
import { backupFileName, backupText, onlyWritten } from '../logic/backup-file'

export const backUpNow = () =>
  attempt('Could not back up', async () => {
    await saveBackup(backupFileName, saveFile)
  })

export async function saveBackup(
  fileName: (today: string) => string,
  save: typeof saveFile,
  // The profile is read before anything is awaited. A tab that no longer knows it must write
  // nothing, not a readable file of one with a password.
  { kind = 'manual', profile = tabProfile() }: { kind?: BackupKind; profile?: TabProfile } = {},
) {
  const { encryption } = profile!
  const { wasChanged, ...data } = await takeBackupData(kind)
  const now = new Date()
  const createdAt = now.toISOString()
  let saved = false
  try {
    const readable = backupText(kind === 'before-update' ? onlyWritten(data) : data, {
      appVersion: __APP_VERSION__,
      createdAt,
    })
    const text = encryption ? await protectBackup(readable, encryption) : readable
    saved = await save(fileName(calendarDate(now)), text, 'application/json')
  } finally {
    // Without a file, what had changed is still in none.
    if (!saved && wasChanged && kind === 'manual') {
      await noteChange()
    }
  }
  if (saved && kind !== 'before-update') {
    await (kind === 'automatic' ? saveLastAutomaticBackup : saveLastBackup)(createdAt)
  }
}
