import { readLastBackup } from '@/db/backup'
import { showMessage } from '@/shared/undo/undo-store'
import { isOfferDue } from '../logic/backup-due'
import { backUpNow } from './back-up-now'

export async function offerBackup(rowsEntered: boolean) {
  if (isOfferDue(rowsEntered, await readLastBackup(), new Date())) {
    showMessage('No backup in the last day.', backUpNow, 'Back up now')
  }
}
