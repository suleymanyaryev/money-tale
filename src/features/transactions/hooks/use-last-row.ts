import { useMemo } from 'react'
import { receiptLinesQuery } from '@/db/receipts'
import { transactionsWithTransferPartsQuery } from '@/db/transfers'
import { gridRows, receiptRows } from '../logic/grid-rows'
import { proposalGridRows } from '../logic/proposal'
import type { OpenReceipt } from '../logic/slip'
import { useEntered } from '../stores/entered'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { useTransactions } from './use-transactions'

export function useLastRow(receipt: OpenReceipt | undefined, date: string, walletId: string) {
  const ids = useEntered((state) => state.ids)
  const empty = useEntered((state) => state.empty)
  const lastId = ids.at(-1)
  const found = useTransactions(transactionsWithTransferPartsQuery(lastId ? [lastId] : []))
  const lines = useTransactions(receiptLinesQuery(receipt?.id ?? ''))
  const proposal = useScanQueue(openProposal)
  // The commands made from the row are registered in an effect, so a new row each time would loop.
  return useMemo(() => {
    if (proposal) {
      return proposalGridRows(proposal.header, proposal.rows).at(-1)
    }
    return (
      receipt
        ? receiptRows(receipt.id, ids, lines ?? [], empty, receipt)
        : gridRows(ids.slice(-1), found ?? [], empty, { date, walletId })
    ).at(-1)
  }, [date, empty, found, ids, lines, proposal, receipt, walletId])
}
