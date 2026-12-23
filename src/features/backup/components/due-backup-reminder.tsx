import { reminderQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { useToday } from '@/shared/date/use-today'
import { daysSince, isReminderDue } from '../logic/backup-due'
import { backUpNow } from '../utils/back-up-now'
import { BackupReminder } from './backup-reminder'

/** The reminder line, and nothing while no backup is due. */
export function DueBackupReminder() {
  const today = useToday()
  const stored = useLiveQuery(reminderQuery)?.[0]
  if (!stored || !isReminderDue(stored, today)) {
    return null
  }
  const { lastBackupAt } = stored
  return (
    <div className="border-b border-edge bg-tint">
      <BackupReminder
        days={lastBackupAt === null ? null : daysSince(lastBackupAt, today)}
        onBackUp={() => void backUpNow()}
      />
    </div>
  )
}
