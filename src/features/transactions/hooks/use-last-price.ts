import type { CurrencyCode } from '@/shared/money/currencies'
import type { GridRow } from '../logic/cell-value'
import { lastPrice } from '../logic/last-price'
import { usePurchases } from './use-purchases'

/** Of the purchases before the row. With no quantity there is no price per unit, and money back is no price. */
export function useLastPrice(row: GridRow, currency: CurrencyCode) {
  const purchases = usePurchases(row.itemId, row.productId)
  return row.quantity === null || row.refund
    ? undefined
    : lastPrice(purchases, { ...row, currency })
}
