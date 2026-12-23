import { lastBackupQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { dateTimeText } from '@/shared/date/calendar-date'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { backUpNow } from '../utils/back-up-now'

export function BackupSettings() {
  const lastBackup = useLiveQuery(lastBackupQuery)
  const madeAt = lastBackup?.[0]?.value
  return (
    <SettingGroup title="Backup">
      <SettingRow name="Last backup">
        {lastBackup && (madeAt ? dateTimeText(madeAt) : 'Never')}
      </SettingRow>
      <Button primary className="justify-self-start" onClick={() => void backUpNow()}>
        Back up now
      </Button>
    </SettingGroup>
  )
}
