import { debtCategory, transferCategory } from '@/shared/category/built-in-categories'
import { convertMinor } from '@/shared/money/money'

/**
 * What the row adds to a total. With all wallets, that is the main currency at the row's stored rate,
 * and nothing for half of a transfer or a debt transaction. With one wallet, it is what entered or left that wallet.
 */
export function rowValue(
  row: { amount: number; rate: number; categoryId: string | null },
  inMain: boolean,
) {
  if (!inMain) {
    return row.amount
  }
  const isNoFlow = row.categoryId === transferCategory.id || row.categoryId === debtCategory.id
  return isNoFlow ? 0 : convertMinor(row.amount, row.rate)
}
