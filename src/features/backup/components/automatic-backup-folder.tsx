import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { useBackupFolderText } from '../hooks/use-backup-folder-text'
import { chooseBackupFolder } from '../utils/choose-backup-folder'

export function AutomaticBackupFolder() {
  const folder = useBackupFolderText()
  return (
    <SettingRow name="Automatic backup folder">
      <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {folder && <span className="wrap-anywhere">{folder}</span>}
        <Button onClick={() => void chooseBackupFolder()}>Choose folder</Button>
      </span>
    </SettingRow>
  )
}
