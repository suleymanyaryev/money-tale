import { IntegrityError } from '@/db/integrity'
import { addTransaction } from '@/db/transactions'
import type { TransactionLine } from '../logic/quick-line'
import { useBatch } from '../stores/batch'

/** Saves the line and puts it in the batch. Returns why nothing was saved, if so. */
export async function enterLine(line: TransactionLine) {
  try {
    const row = await addTransaction(line)
    useBatch.setState((state) => ({ ids: [...state.ids, row.id] }))
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not save the line', error)
    return 'Could not save the line.'
  }
}
