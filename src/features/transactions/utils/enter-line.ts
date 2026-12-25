import { IntegrityError } from '@/shared/errors/integrity-error'
import { addTransaction } from '@/db/transactions'
import { addTransfer } from '@/db/transfers'
import type { TransactionLine } from '../logic/read-ordinary-line'
import type { TransferLine } from '../logic/read-transfer'
import { useEntered } from '../stores/entered'
import { useList } from '../stores/list'
import { noteRowsEntered } from './entering-visit'
import { saveReceiptLine } from './save-receipt-line'

const joinEntered = (id: string) => useEntered.setState(({ ids }) => ({ ids: [...ids, id] }))

export async function enterLine(line: TransactionLine | TransferLine, onReceipt: boolean) {
  try {
    if (line.kind === 'transfer') {
      const { out } = await addTransfer(line)
      joinEntered(out.id)
    } else if (onReceipt) {
      await saveReceiptLine(line)
    } else {
      const { id } = await addTransaction(line)
      joinEntered(id)
    }
    noteRowsEntered()
    useList.setState({ month: undefined })
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not save the line', error)
    return 'Could not save the line.'
  }
}
