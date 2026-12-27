import { useEffect } from 'react'
import { onDataChange } from '@/db/backup'
import { beforeWindowCloses } from '@/shared/desktop/before-window-closes'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { setWriteAtExit } from '@/shared/profile/pending-writes'
import { writeAutomaticBackup } from '../utils/write-automatic-backup'

const tenMinutes = 10 * 60 * 1000

/** Mounted above the first start question, as a backup can be restored there. */
export function AutomaticBackup() {
  useEffect(() => {
    if (!isDesktopApp) {
      return
    }
    let wait: ReturnType<typeof setTimeout> | undefined
    const waitAgain = () => {
      clearTimeout(wait)
      wait = setTimeout(() => void writeAutomaticBackup(), tenMinutes)
    }
    // Quitting from the Dock or logging out closes no window, so the last run may have left a change.
    waitAgain()
    const stopWatching = onDataChange(waitAgain)
    const stopListening = beforeWindowCloses(writeAutomaticBackup)
    const stopWritingAtExit = setWriteAtExit(writeAutomaticBackup)
    return () => {
      clearTimeout(wait)
      stopWatching()
      stopListening()
      stopWritingAtExit()
    }
  }, [])
  return null
}
