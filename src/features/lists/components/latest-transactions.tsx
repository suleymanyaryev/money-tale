import { dayText } from '@/shared/date/calendar-date'
import { cn } from '@/shared/lib/cn'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import type { LatestTransaction } from '../logic/entries'

interface LatestTransactionsProps {
  /** Undefined until they are read, when only the heading shows. */
  transactions: LatestTransaction[] | undefined
  /** Whether nothing else uses the entry either. */
  deletable: boolean
}

export function LatestTransactions({ transactions, deletable }: LatestTransactionsProps) {
  return (
    <div>
      <h3 className="text-sm font-semibold">Latest transactions</h3>
      {transactions &&
        (transactions.length === 0 ? (
          <p className="mt-1 rounded-xl border border-edge bg-surface px-3 py-2 text-muted">
            {deletable ? 'None, so it can be deleted' : 'None'}
          </p>
        ) : (
          <ul
            aria-label="Latest transactions"
            className="mt-1 overflow-hidden rounded-xl border border-edge bg-surface text-sm"
          >
            {transactions.map(({ id, date, amount, currency, label }) => (
              <li
                key={id}
                className="flex items-baseline justify-between gap-3 border-b border-edge px-3 py-1.5 last:border-0"
              >
                <span className="min-w-0 truncate">{label ?? 'No category'}</span>
                <span className="text-xs text-muted">{dayText(date)}</span>
                <span className={cn('tabular-nums', amount < 0 && 'text-danger')}>
                  {minusOnlyAmount(amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}
