import { addReceiptLine } from '@/db/receipts'
import type { TransactionDraft } from '@/db/transactions'
import { useEntered } from '../stores/entered'
import { unfoldOpenReceipt } from './fold-receipt'

export async function saveReceiptLine(line: TransactionDraft) {
  const saved = await addReceiptLine(line)
  unfoldOpenReceipt()
  useEntered.setState({ newLine: saved.id })
  return saved
}
