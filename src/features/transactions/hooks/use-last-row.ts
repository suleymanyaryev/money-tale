import { useMemo } from 'react'
import { receiptLinesQuery } from '@/db/receipts'
import { transactionsByIdsQuery } from '@/db/transactions'
import { gridRows, receiptRows } from '../logic/grid-rows'
import type { OpenReceipt } from '../logic/slip'
import { useBatch } from '../stores/batch'
import { useTransactions } from './use-transactions'

/**
 * The last row of the grid, saved or not: a line of the open receipt, or a single row. The date and
 * wallet are those of a single row that has none of its own.
 */
export function useLastRow(receipt: OpenReceipt | undefined, date: string, walletId: string) {
  const ids = useBatch((state) => state.ids)
  const empty = useBatch((state) => state.empty)
  const lastId = ids.at(-1)
  const found = useTransactions(transactionsByIdsQuery(lastId ? [lastId] : []))
  const lines = useTransactions(receiptLinesQuery(receipt?.id ?? ''))
  // The commands made from the row are registered in an effect, so a new row each time would loop.
  return useMemo(
    () =>
      (receipt
        ? receiptRows(receipt.id, ids, lines ?? [], empty, receipt)
        : gridRows(ids.slice(-1), found ?? [], empty, { date, walletId })
      ).at(-1),
    [date, empty, found, ids, lines, receipt, walletId],
  )
}
