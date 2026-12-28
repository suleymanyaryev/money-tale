import { countText } from '@/shared/lib/count-text'
import { Button } from '@/shared/ui/button'

interface BackupReminderProps {
  /** Whole days since the last backup, or null when there is none yet. */
  days: number | null
  onBackUp: () => void
}

const ageText = (days: number) =>
  `Last backup ${countText(days)} ${days === 1 ? 'day' : 'days'} ago`

export function BackupReminder({ days, onBackUp }: BackupReminderProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
      <p className="text-muted">{days === null ? 'No backup yet' : ageText(days)}</p>
      <Button onClick={onBackUp}>Back up now</Button>
    </div>
  )
}
