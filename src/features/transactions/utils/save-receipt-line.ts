import { addReceiptLine } from '@/db/receipts'
import type { TransactionDraft } from '@/db/transactions'
import { useBatch } from '../stores/batch'
import { unfoldOpenReceipt } from './fold-receipt'

export async function saveReceiptLine(line: TransactionDraft) {
  const saved = await addReceiptLine(line)
  unfoldOpenReceipt()
  useBatch.setState({ newLine: saved.id })
  return saved
}
