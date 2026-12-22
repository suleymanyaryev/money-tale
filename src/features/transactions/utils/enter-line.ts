import { IntegrityError } from '@/shared/errors/integrity-error'
import { addReceiptLine } from '@/db/receipts'
import { addTransaction } from '@/db/transactions'
import type { TransactionLine } from '../logic/quick-line'
import { useBatch } from '../stores/batch'
import { useList } from '../stores/list'
import { unfoldOpenReceipt } from './fold-receipt'

export async function enterLine(line: TransactionLine, onReceipt: boolean) {
  try {
    if (onReceipt) {
      const { id } = await addReceiptLine(line)
      unfoldOpenReceipt()
      useBatch.setState({ newLine: id })
    } else {
      const { id } = await addTransaction(line)
      useBatch.setState((state) => ({ ids: [...state.ids, id] }))
    }
    useList.setState({ month: undefined })
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not save the line', error)
    return 'Could not save the line.'
  }
}
