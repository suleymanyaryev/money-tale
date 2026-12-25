import { lastBackupQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { KeyPill } from '@/shared/commands/key-pill'
import { dateTimeText } from '@/shared/date/calendar-date'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { backUpNow } from '../utils/back-up-now'
import { chooseBackup } from '../utils/choose-backup'
import { ReminderDays } from './reminder-days'

export function BackupSettings() {
  const lastBackup = useLiveQuery(lastBackupQuery)
  const madeAt = lastBackup?.[0]?.value
  return (
    <SettingGroup title="Backup">
      <SettingRow name="Last backup">
        {lastBackup && (madeAt ? dateTimeText(madeAt) : 'Never')}
      </SettingRow>
      <SettingRow name="Backup reminder">
        <ReminderDays />
      </SettingRow>
      <div className="flex flex-wrap gap-2">
        <Button primary onClick={() => void backUpNow()}>
          Back up now <KeyPill command="back-up-now" />
        </Button>
        <Button onClick={chooseBackup}>
          Restore a backup <KeyPill command="restore-backup" />
        </Button>
      </div>
    </SettingGroup>
  )
}
