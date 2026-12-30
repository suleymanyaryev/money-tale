import { dayText } from '@/shared/date/calendar-date'
import { formatAmount } from '@/shared/money/money'

interface SameReceiptProps {
  shop: string
  date: string
  printedTotal: number
}

/** Over a proposal that was perhaps entered before. */
export function SameReceipt({ shop, date, printedTotal }: SameReceiptProps) {
  return (
    <p
      role="status"
      className="border-b border-(--color-warning-border) bg-caution-soft px-4 py-1 text-[13px]"
    >
      <b>A saved receipt has the same shop, date and printed total:</b> {shop}, {dayText(date)},{' '}
      {/* With no currency: the saved one may be in another. */}
      {formatAmount(printedTotal, 'TMT')}. Accepting adds a second one.
    </p>
  )
}
