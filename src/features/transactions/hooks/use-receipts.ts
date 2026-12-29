import { linesOfReceiptsQuery, receiptsByIdsQuery } from '@/db/receipts'
import { useLiveQuery } from '@/db/use-live-query'
import type { SavedReceipt } from '../logic/total-check'

/**
 * In the order of the ids, without those that are gone. Undefined until the first answer. After
 * that, one of an id that was just added is missing until it is read.
 */
export function useReceipts(ids: string[]): SavedReceipt[] | undefined {
  const found = useLiveQuery(receiptsByIdsQuery(ids))
  const allLines = useLiveQuery(linesOfReceiptsQuery(ids))
  return (
    found &&
    allLines &&
    ids
      .map((id) => found.find((receipt) => receipt.id === id))
      .filter((receipt) => receipt !== undefined)
      .map((receipt) => ({
        ...receipt,
        lines: allLines.filter(({ receiptId }) => receiptId === receipt.id),
      }))
      .filter(({ lines }) => lines.length > 0)
  )
}
