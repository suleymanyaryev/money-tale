import { fullDayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { signedAmount } from '@/shared/money/amount-text'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { isMark, markText, type DetailField } from '../logic/details'
import { periodForReading } from '../logic/period'
import { transferRateText } from '../logic/transfer-rate'
import { CategoryLabel } from './category-label'

interface DetailValueProps {
  field: DetailField
  row: ListedTransaction
  text: string
  look: CategoryLook | undefined
  currency: CurrencyCode
  mainCurrency: CurrencyCode
}

export function DetailValue({ field, row, text, look, currency, mainCurrency }: DetailValueProps) {
  if (field === 'category') {
    return <CategoryLabel look={look} size={18} />
  }
  if (isMark(field)) {
    return markText(field, row)
  }
  if (field === 'amount') {
    return <span className="tabular-nums">{signedAmount(row.amount, currency)}</span>
  }
  if (field === 'before discount' && row.priceBeforeDiscount !== null) {
    return <span className="tabular-nums">{signedAmount(row.priceBeforeDiscount, currency)}</span>
  }
  if (field === 'period' && row.periodStart !== null) {
    return periodForReading(row)
  }
  if (field === 'original amount' && row.originalAmount !== null) {
    return (
      <span className="tabular-nums">
        {signedAmount(row.originalAmount, row.originalCurrency!)}
      </span>
    )
  }
  if (field === 'rate') {
    return transferRateText({ of: currency, in: mainCurrency, rate: row.rate })
  }
  if (field === 'price per unit' || field === 'last price' || field === 'implied rate') {
    return <span className="block truncate text-muted">{text}</span>
  }
  if (field === 'date') {
    return fullDayText(row.date)
  }
  // A line of a receipt has no text only until its receipt is read.
  if (field === 'receipt' && row.receiptId) {
    return <span className="block truncate">{text}</span>
  }
  return text ? (
    <span className="block truncate">{text}</span>
  ) : (
    <span className="text-muted">none</span>
  )
}
