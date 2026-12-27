import {
  noteAutomaticChange,
  noteChange,
  saveLastAutomaticBackup,
  saveLastBackup,
  takeBackupData,
} from '@/db/backup'
import { calendarDate } from '@/shared/date/calendar-date'
import { saveFile } from '@/shared/download/save-file'
import { attempt } from '@/shared/undo/undo-actions'
import { backupFileName, backupText } from '../logic/backup-file'

export const backUpNow = () =>
  attempt('Could not back up', async () => {
    await saveBackup(backupFileName, saveFile)
  })

export async function saveBackup(
  fileName: (today: string) => string,
  save: typeof saveFile,
  kind: 'manual' | 'automatic' = 'manual',
) {
  const { wasChanged, ...data } = await takeBackupData(kind)
  const now = new Date()
  const createdAt = now.toISOString()
  let saved = false
  try {
    saved = await save(
      fileName(calendarDate(now)),
      backupText(data, { appVersion: __APP_VERSION__, createdAt }),
      'application/json',
    )
  } finally {
    // Without a file, what had changed is still in none.
    if (!saved && wasChanged) {
      await noteChange()
    }
    if (!saved && kind === 'automatic') {
      await noteAutomaticChange()
    }
  }
  if (saved) {
    await (kind === 'automatic' ? saveLastAutomaticBackup : saveLastBackup)(createdAt)
  }
}
