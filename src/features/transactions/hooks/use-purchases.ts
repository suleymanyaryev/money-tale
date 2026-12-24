import { purchasesQuery } from '@/db/transaction-queries'
import { useLiveQuery } from '@/db/use-live-query'

export function usePurchases(itemId: string | null, productId: string | null) {
  const rows = useLiveQuery(purchasesQuery(itemId ?? '', productId)) ?? []
  // The rows of the item before stay until the new ones are read.
  return rows.filter((row) => row.itemId === itemId && row.productId === productId)
}
