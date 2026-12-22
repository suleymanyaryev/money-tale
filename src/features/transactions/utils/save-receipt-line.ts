import { addReceiptLine } from '@/db/receipts'
import type { TransactionLine } from '../logic/quick-line'
import { useBatch } from '../stores/batch'
import { unfoldOpenReceipt } from './fold-receipt'

export async function saveReceiptLine(line: TransactionLine) {
  const saved = await addReceiptLine(line)
  unfoldOpenReceipt()
  useBatch.setState({ newLine: saved.id })
  return saved
}
