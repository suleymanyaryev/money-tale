import { readLastBackup } from '@/db/backup'
import { showOffer } from '@/shared/undo/undo-store'
import { isOfferDue } from '../logic/backup-due'
import { backUpNow } from './back-up-now'

export async function offerBackup() {
  if (isOfferDue(await readLastBackup(), new Date())) {
    showOffer('No backup in the last day.', backUpNow, 'Back up now')
  }
}
