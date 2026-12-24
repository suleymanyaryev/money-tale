import { transactionsByIdsQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { isAddable } from '../logic/is-addable'
import { useList } from '../stores/list'

/** Ids and not rows, which are new on every render and would offer the commands without end. */
export function useReceiptTargets(targetId: string | undefined, onReceipt: boolean) {
  const inList = usePaneStore((state) => state.activeNumber === 1)
  const receiptRow = useList((state) => state.receiptRow)
  const target = useLiveQuery(transactionsByIdsQuery(targetId ? [targetId] : []))?.find(
    ({ id }) => id === targetId,
  )
  return {
    continuable: (inList ? receiptRow : undefined) ?? target?.receiptId,
    inReceiptId: target?.receiptId ? target.id : undefined,
    addableId: onReceipt && target && isAddable(target) ? target.id : undefined,
  }
}
