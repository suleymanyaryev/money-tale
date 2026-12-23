import { dayText } from '@/shared/date/calendar-date'
import { cn } from '@/shared/lib/cn'
import { signedAmount } from '@/shared/money/amount-text'
import { balanceWords } from '../logic/balance-words'
import type { HistoryLine } from '../logic/debt-history'

export function DebtTableRow({
  line: { date, words, amount, currency, note, after },
}: {
  line: HistoryLine
}) {
  return (
    <tr className="border-b border-edge last:border-0">
      <td className="px-2 py-1.5 whitespace-nowrap text-muted">{dayText(date)}</td>
      <td className="min-w-32 px-2 py-1.5">{words}</td>
      <td className="px-2 py-1.5 text-right whitespace-nowrap tabular-nums">
        {signedAmount(amount, currency)}
      </td>
      <td className="min-w-28 px-2 py-1.5 wrap-anywhere text-muted">{note}</td>
      <td
        className={cn('min-w-28 px-2 py-1.5 text-right tabular-nums', after < 0 && 'text-danger')}
      >
        {balanceWords({ currency, debt: after })}
      </td>
    </tr>
  )
}
