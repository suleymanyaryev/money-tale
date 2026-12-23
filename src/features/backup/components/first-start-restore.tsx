import { UndoMessage } from '@/shared/undo/undo-message'
import { Button } from '@/shared/ui/button'
import { chooseBackup } from '../utils/choose-backup'
import { RestoreBackup } from './restore-backup'

/** The first start screen stands before the app shell, so it needs its own dialog and message. */
export function FirstStartRestore() {
  return (
    <>
      <Button onClick={chooseBackup} className="justify-center">
        Restore a backup
      </Button>
      {/* No page holds anything of the data before, so nothing starts over. */}
      <RestoreBackup onRestored={() => {}} />
      <UndoMessage />
    </>
  )
}
