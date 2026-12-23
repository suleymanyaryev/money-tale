import { useId } from 'react'
import { dayText } from '@/shared/date/calendar-date'
import { cn } from '@/shared/lib/cn'
import { signedAmount } from '@/shared/money/amount-text'
import { balanceWords } from '../logic/balance-words'
import { debtHistory, type DebtTransaction } from '../logic/debt-history'

export function DebtTable({ transactions }: { transactions: DebtTransaction[] }) {
  const headingId = useId()
  return (
    <div className="min-w-0">
      <h3 id={headingId} className="text-sm font-semibold">
        Debt transactions
      </h3>
      <div className="mt-1 overflow-x-auto rounded-xl border border-edge bg-surface">
        <table aria-labelledby={headingId} className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-edge">
              <th className="px-3 py-1.5 font-normal">Date</th>
              <th className="px-3 py-1.5 font-normal">What</th>
              <th className="px-3 py-1.5 text-right font-normal">Amount</th>
              <th className="px-3 py-1.5 font-normal">Note</th>
              <th className="px-3 py-1.5 text-right font-normal">Balance after</th>
            </tr>
          </thead>
          <tbody>
            {debtHistory(transactions).map(({ id, date, words, amount, currency, note, after }) => (
              <tr key={id} className="border-b border-edge last:border-0">
                <td className="px-3 py-1.5 whitespace-nowrap text-muted">{dayText(date)}</td>
                <td className="min-w-32 px-3 py-1.5">{words}</td>
                <td className="px-3 py-1.5 text-right whitespace-nowrap tabular-nums">
                  {signedAmount(amount, currency)}
                </td>
                <td className="min-w-28 px-3 py-1.5 wrap-anywhere text-muted">{note}</td>
                <td
                  className={cn(
                    'px-3 py-1.5 text-right whitespace-nowrap tabular-nums',
                    after < 0 && 'text-danger',
                  )}
                >
                  {balanceWords({ currency, debt: after })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
