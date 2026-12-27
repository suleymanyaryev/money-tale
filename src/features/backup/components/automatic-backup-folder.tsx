import { backupFolderQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { backupFolderText } from '@/shared/desktop/backup-folder'
import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { chooseBackupFolder } from '../utils/choose-backup-folder'

export function AutomaticBackupFolder() {
  const rows = useLiveQuery(backupFolderQuery)
  return (
    <SettingRow name="Automatic backup folder">
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {rows && <span className="wrap-anywhere">{backupFolderText(rows[0]?.value)}</span>}
        <Button onClick={() => void chooseBackupFolder()}>Choose folder</Button>
      </span>
    </SettingRow>
  )
}
