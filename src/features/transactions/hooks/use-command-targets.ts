import { transactionsByIdsQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'
import { correctionCategory } from '@/shared/category/built-in-categories'
import { isDebt } from '../logic/is-debt'
import { useList } from '../stores/list'

/** Ids and not rows, which are new on every render and would offer the commands without end. */
export function useCommandTargets(targetId: string | undefined, onReceipt: boolean) {
  const receiptRow = useList((state) => state.receiptRow)
  const target = useLiveQuery(transactionsByIdsQuery(targetId ? [targetId] : []))?.find(
    ({ id }) => id === targetId,
  )
  const isAddable =
    target &&
    !target.receiptId &&
    !target.transferId &&
    !isDebt(target) &&
    target.categoryId !== correctionCategory.id
  return {
    continuable: target?.receiptId ?? receiptRow,
    inReceiptId: target?.receiptId ? target.id : undefined,
    addableId: onReceipt && isAddable ? target.id : undefined,
    itemId: target?.itemId ?? undefined,
    productId: target?.productId ?? undefined,
  }
}
