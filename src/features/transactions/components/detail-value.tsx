import { debtCategory } from '@/shared/category/built-in-categories'
import { signedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { detailDate, isMark, markText, type DetailField } from '../logic/details'
import { shownOriginalAmount } from '../logic/original-amount'
import { periodForReading } from '../logic/period'
import { CategoryLabel } from './category-label'

interface DetailValueProps {
  field: DetailField
  row: ListedTransaction
  text: string
  look: CategoryLook | undefined
  currency: CurrencyCode
}

export function DetailValue({ field, row, text, look, currency }: DetailValueProps) {
  if (field === 'category') {
    return <CategoryLabel look={look} size={18} />
  }
  if (isMark(field)) {
    return markText(field, row)
  }
  if (field === 'amount') {
    return (
      <span className="tabular-nums">
        {row.categoryId === debtCategory.id
          ? signedAmount(row.amount, currency)
          : formatAmount(Math.abs(row.amount), currency)}
      </span>
    )
  }
  if (field === 'before discount' && row.priceBeforeDiscount !== null) {
    return (
      <span className="tabular-nums">
        {formatAmount(Math.abs(row.priceBeforeDiscount), currency)}
      </span>
    )
  }
  if (field === 'period' && row.periodStart !== null) {
    return periodForReading(row)
  }
  if (field === 'original amount' && row.originalAmount !== null) {
    return <span className="tabular-nums">{shownOriginalAmount(row)}</span>
  }
  if (field === 'date') {
    return detailDate(row.date)
  }
  return text ? (
    <span className="block truncate">{text}</span>
  ) : (
    <span className="text-muted">none</span>
  )
}
