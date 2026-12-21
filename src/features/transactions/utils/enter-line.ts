import { IntegrityError } from '@/shared/errors/integrity-error'
import { addTransaction } from '@/db/transactions'
import type { TransactionLine } from '../logic/quick-line'
import { useBatch } from '../stores/batch'
import { useList } from '../stores/list'

export async function enterLine(line: TransactionLine) {
  try {
    const row = await addTransaction(line)
    useBatch.setState((state) => ({ ids: [...state.ids, row.id] }))
    useList.setState({ month: undefined })
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not save the line', error)
    return 'Could not save the line.'
  }
}
