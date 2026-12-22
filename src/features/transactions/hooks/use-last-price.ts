import type { CurrencyCode } from '@/shared/money/currencies'
import type { GridRow } from '../logic/cell-value'
import { lastPrice } from '../logic/last-price'
import { usePurchases } from './use-purchases'

/** Of the purchases before the row. A row with no quantity has no price per unit to compare. */
export function useLastPrice(row: GridRow, currency: CurrencyCode) {
  const purchases = usePurchases(row.itemId, row.productId)
  return row.quantity === null ? undefined : lastPrice(purchases, { ...row, currency })
}
