import { linesOfReceiptsQuery, receiptsByIdsQuery } from '@/db/receipts'
import { useLiveQuery } from '@/db/use-live-query'
import type { SavedReceipt } from '../logic/total-check'

/** In the order of the ids, without those that are gone or not read yet. */
export function useReceipts(ids: string[]): SavedReceipt[] {
  const found = useLiveQuery(receiptsByIdsQuery(ids)) ?? []
  const allLines = useLiveQuery(linesOfReceiptsQuery(ids)) ?? []
  return ids
    .map((id) => found.find((receipt) => receipt.id === id))
    .filter((receipt) => receipt !== undefined)
    .map((receipt) => ({
      ...receipt,
      lines: allLines.filter(({ receiptId }) => receiptId === receipt.id),
    }))
    .filter(({ lines }) => lines.length > 0)
}
