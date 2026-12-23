import { readBackupData, saveLastBackup } from '@/db/backup'
import { calendarDate } from '@/shared/date/calendar-date'
import { downloadFile } from '@/shared/download/download-file'
import { attempt } from '@/shared/undo/undo-actions'
import { backupFileName, backupText } from '../logic/backup-file'

/** The app cannot know whether the file was kept, so starting the download counts as the backup. */
export const backUpNow = () =>
  attempt('Could not back up', async () => {
    const data = await readBackupData()
    const now = new Date()
    const createdAt = now.toISOString()
    downloadFile(
      backupFileName(calendarDate(now)),
      backupText(data, { appVersion: __APP_VERSION__, createdAt }),
      'application/json',
    )
    await saveLastBackup(createdAt)
  })
