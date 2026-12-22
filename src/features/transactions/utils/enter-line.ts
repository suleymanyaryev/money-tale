import { IntegrityError } from '@/shared/errors/integrity-error'
import { addTransaction } from '@/db/transactions'
import { addTransfer } from '@/db/transfers'
import type { TransactionLine } from '../logic/quick-line'
import type { TransferLine } from '../logic/read-transfer'
import { useBatch } from '../stores/batch'
import { useList } from '../stores/list'
import { saveReceiptLine } from './save-receipt-line'

export async function enterLine(line: TransactionLine | TransferLine, onReceipt: boolean) {
  try {
    if ('toWalletId' in line) {
      await addTransfer(line)
    } else if (onReceipt) {
      await saveReceiptLine(line)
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
