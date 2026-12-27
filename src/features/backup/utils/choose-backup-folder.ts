import { saveBackupFolder } from '@/db/backup'
import { chooseFolder } from '@/shared/desktop/choose-folder'
import { attempt } from '@/shared/undo/undo-actions'

export const chooseBackupFolder = () =>
  attempt('Could not choose the folder', async () => {
    const folder = await chooseFolder()
    const cancelled = folder === null
    if (!cancelled) {
      await saveBackupFolder(folder)
    }
  })
