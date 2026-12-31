import { Button } from '@/shared/ui/button'
import { SettingRow } from '@/shared/ui/setting-row'
import { useBackupFolderText } from '../hooks/use-backup-folder-text'
import { chooseBackupFolder } from '../utils/choose-backup-folder'

export function AutomaticBackupFolder() {
  const folder = useBackupFolderText()
  return (
    <SettingRow
      name="Automatic backup folder"
      action={<Button onClick={() => void chooseBackupFolder()}>Choose folder</Button>}
    >
      {folder ?? ''}
    </SettingRow>
  )
}
