import type { ReactNode } from 'react'
import type { lastBackupQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { dateTimeText } from '@/shared/date/calendar-date'
import { SettingRow } from '@/shared/ui/setting-row'

interface BackupTimeProps {
  name: string
  query: typeof lastBackupQuery
  action?: ReactNode
}

export function BackupTime({ name, query, action }: BackupTimeProps) {
  const lastBackup = useLiveQuery(query)
  const madeAt = lastBackup?.[0]?.value
  const never = lastBackup ? 'Never' : ''
  return (
    <SettingRow name={name} action={action}>
      {madeAt ? dateTimeText(madeAt) : never}
    </SettingRow>
  )
}
