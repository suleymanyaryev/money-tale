import { useEffect, useState } from 'react'
import { backupFolderQuery, takenFolderQuery } from '@/db/backup'
import { useLiveQuery } from '@/db/use-live-query'
import { useProfileName } from '@/features/profiles'
import { backupFolderText } from '@/shared/desktop/backup-folder'
import { profileFolder } from '../utils/profile-folder'

/** Where the files of the open profile go. Undefined until the database and the disk have answered. */
export function useBackupFolderText() {
  const chosen = useLiveQuery(backupFolderQuery)
  const taken = useLiveQuery(takenFolderQuery)
  const profileName = useProfileName()
  const [text, setText] = useState<string>()

  useEffect(() => {
    if (!chosen || !taken) {
      return
    }
    let replaced = false
    const chosenFolder = chosen[0]?.value
    profileFolder(taken[0]?.value, chosenFolder, profileName).then(
      (folder) => {
        if (!replaced) {
          setText(backupFolderText(chosenFolder, folder))
        }
      },
      (error: unknown) => console.error('Could not look for the backup folder', error),
    )
    return () => {
      replaced = true
    }
  }, [chosen, taken, profileName])

  return text
}
