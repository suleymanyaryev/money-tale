import { noteChange, saveLastBackup, takeBackupData } from '@/db/backup'
import { calendarDate } from '@/shared/date/calendar-date'
import { downloadFile } from '@/shared/download/download-file'
import { attempt } from '@/shared/undo/undo-actions'
import { backupFileName, backupText } from '../logic/backup-file'

export const backUpNow = () => attempt('Could not back up', () => downloadBackup(backupFileName))

/** The app cannot know whether the file was kept, so starting the download counts as the backup. */
export async function downloadBackup(fileName: (today: string) => string) {
  const { wasChanged, ...data } = await takeBackupData()
  const now = new Date()
  const createdAt = now.toISOString()
  try {
    downloadFile(
      fileName(calendarDate(now)),
      backupText(data, { appVersion: __APP_VERSION__, createdAt }),
      'application/json',
    )
  } catch (error) {
    // There is no file, so what had changed is still in none.
    if (wasChanged) {
      await noteChange()
    }
    throw error
  }
  await saveLastBackup(createdAt)
}
