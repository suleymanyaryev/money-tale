import { dayMonthText, dayText } from '@/shared/date/calendar-date'
import { cn } from '@/shared/lib/cn'
import { signedAmount } from '@/shared/money/amount-text'
import type { ReportRow } from '../logic/report'
import { DetailRow, type DetailRowProps } from './detail-row'

interface ChosenTransactionRowProps extends Omit<DetailRowProps, 'className' | 'children'> {
  transaction: ReportRow
  /** Whether its date names the year. */
  hasYear: boolean
}

export function ChosenTransactionRow({ transaction, hasYear, ...row }: ChosenTransactionRowProps) {
  const { date, amount, currency, itemName, note, name, shopName } = transaction
  return (
    <DetailRow
      className={cn(
        'py-1.5',
        hasYear ? 'grid-cols-[5.25rem_minmax(0,1fr)_auto]' : 'grid-cols-[3rem_minmax(0,1fr)_auto]',
      )}
      {...row}
    >
      <span className="text-xs whitespace-nowrap text-muted tabular-nums">
        {hasYear ? dayText(date) : dayMonthText(date)}
      </span>{' '}
      <span className="truncate">
        {itemName ??
          (note ? (
            <span className="text-muted italic">{note}</span>
          ) : (
            <span className="text-muted">{name ?? 'No category'}</span>
          ))}
        {shopName && <span className="text-xs text-muted"> · {shopName}</span>}
      </span>{' '}
      <span className="whitespace-nowrap tabular-nums">{signedAmount(amount, currency)}</span>
    </DetailRow>
  )
}
