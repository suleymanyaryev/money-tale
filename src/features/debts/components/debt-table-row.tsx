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
    <tr className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-edge px-3 py-2 last:border-0 @xl:table-row">
      <td className="whitespace-nowrap text-muted @xl:px-2 @xl:py-1.5">{dayText(date)}</td>
      <td className="col-span-2 row-start-2 @xl:min-w-24 @xl:px-2 @xl:py-1.5">{words}</td>
      <td className="text-right whitespace-nowrap tabular-nums @xl:px-2 @xl:py-1.5">
        {signedAmount(amount, currency)}
      </td>
      <td className="col-span-2 wrap-anywhere text-muted empty:hidden @xl:min-w-20 @xl:px-2 @xl:py-1.5 @xl:empty:table-cell">
        {note}
      </td>
      <td className="col-span-2 flex flex-wrap justify-between gap-x-3 @xl:table-cell @xl:px-2 @xl:py-1.5 @xl:min-w-45 @xl:text-right">
        <span className="text-muted @xl:hidden">Balance after </span>
        <span
          className={cn(
            'ml-auto inline-block text-balance tabular-nums @2xl:text-nowrap',
            after < 0 && 'text-danger',
          )}
        >
          {balanceWords({ currency, debt: after })}
        </span>
      </td>
    </tr>
  )
}
