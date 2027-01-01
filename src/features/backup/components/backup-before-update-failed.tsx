import { useState } from 'react'
import { saveBackupFolder } from '@/db/backup'
import { exitProfile, useExitKey } from '@/features/profiles'
import { KeyPill } from '@/shared/commands/key-pill'
import { chooseFolder } from '@/shared/desktop/choose-folder'
import { Button } from '@/shared/ui/button'

/**
 * In place of the app, which stays closed until the backup is saved. The folder is a setting of the
 * profile, so this is the only place to choose another while its disk is gone.
 */
export function BackupBeforeUpdateFailed({ folder }: { folder: string }) {
  useExitKey()
  const [notChosen, setNotChosen] = useState(false)

  async function chooseAnother() {
    setNotChosen(false)
    try {
      const chosen = await chooseFolder()
      if (chosen !== null) {
        await saveBackupFolder(chosen)
        location.reload()
      }
    } catch (error) {
      console.error('Could not choose the folder', error)
      setNotChosen(true)
    }
  }

  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      <div role="alert" className="grid max-w-md justify-items-center gap-3">
        <h1 className="text-lg font-bold">The backup before the update could not be saved</h1>
        <p>
          This version of Money Tale has to change your stored data, and saves a backup of it first.
          Nothing was changed.
        </p>
        <p className="wrap-anywhere">Could not write to {folder}.</p>
        <Button primary onClick={() => location.reload()}>
          Try again
        </Button>
        <Button onClick={() => void chooseAnother()}>Choose another folder</Button>
        {notChosen && (
          <p className="text-sm text-danger">Could not choose the folder. Try again.</p>
        )}
        <Button onClick={exitProfile}>
          Exit profile
          <KeyPill command="exit-profile" />
        </Button>
      </div>
    </div>
  )
}
