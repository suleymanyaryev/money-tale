import { correctionCategory } from '@/shared/category/built-in-categories'
import { convertMinor } from '@/shared/money/money'
import type { ReportRow } from './report'

export type Side = 'expense' | 'income'

/** The side a row counts on. A correction is on none, and a row with no category goes by its sign. */
export function sideOf({ categoryId, kind, amount }: ReportRow): Side | undefined {
  if (categoryId === correctionCategory.id) {
    return undefined
  }
  return kind ?? (amount > 0 ? 'income' : 'expense')
}

/** In the main currency, above zero for money out on the side of the expense. */
export function valueOn(side: Side, { amount, rate }: ReportRow) {
  const converted = convertMinor(amount, rate)
  return side === 'income' ? converted : 0 - converted
}
