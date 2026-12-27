import type { lastBackupQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { dateTimeText } from '@/shared/date/calendar-date'
import { SettingRow } from '@/shared/ui/setting-row'

export function BackupTime({ name, query }: { name: string; query: typeof lastBackupQuery }) {
  const lastBackup = useLiveQuery(query)
  const madeAt = lastBackup?.[0]?.value
  return (
    <SettingRow name={name}>{lastBackup && (madeAt ? dateTimeText(madeAt) : 'Never')}</SettingRow>
  )
}
