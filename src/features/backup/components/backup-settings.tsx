import { lastAutomaticBackupQuery, lastBackupQuery } from '@/db/backup'
import { KeyPill } from '@/shared/commands/key-pill'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { Button } from '@/shared/ui/button'
import { SettingGroup } from '@/shared/ui/setting-group'
import { SettingRow } from '@/shared/ui/setting-row'
import { backUpNow } from '../utils/back-up-now'
import { chooseBackup } from '../utils/choose-backup'
import { AutomaticBackupFolder } from './automatic-backup-folder'
import { BackupTime } from './backup-time'
import { ReminderDays } from './reminder-days'

export function BackupSettings() {
  return (
    <SettingGroup title="Backup">
      <BackupTime
        name="Last backup"
        query={lastBackupQuery}
        action={
          <Button primary onClick={() => void backUpNow()}>
            Back up now <KeyPill command="back-up-now" />
          </Button>
        }
      />
      {isDesktopApp && (
        <>
          <BackupTime name="Last automatic backup" query={lastAutomaticBackupQuery} />
          <AutomaticBackupFolder />
        </>
      )}
      <SettingRow name="Backup reminder">
        <ReminderDays />
      </SettingRow>
      <SettingRow
        name="Restore"
        action={
          <Button onClick={chooseBackup}>
            Restore a backup <KeyPill command="restore-backup" />
          </Button>
        }
      />
    </SettingGroup>
  )
}
