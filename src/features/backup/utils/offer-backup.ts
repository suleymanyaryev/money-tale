import { readLastBackup } from '@/db/backup'
import { showMessage } from '@/shared/undo/undo-store'
import { isOfferDue } from '../logic/backup-due'
import { backUpNow } from './back-up-now'

export async function offerBackup() {
  if (isOfferDue(await readLastBackup(), new Date())) {
    // It comes unasked, so it must not take the place of the Undo key.
    showMessage('No backup in the last day.', backUpNow, 'Back up now', { noKey: true })
  }
}
