import { useId } from 'react'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { debtHistory, type DebtTransaction } from '../logic/debt-history'
import { DebtTableRow } from './debt-table-row'

export function DebtTable({ transactions }: { transactions: DebtTransaction[] }) {
  const headingId = useId()
  return (
    <div className="@container min-w-0">
      <h3 id={headingId} className="text-sm font-semibold">
        Debt transactions
      </h3>
      <ScrollArea className="mt-1 rounded-xl border border-edge bg-surface">
        <table aria-labelledby={headingId} className="block w-full text-left text-sm @xl:table">
          <thead className="sr-only text-xs text-muted @xl:not-sr-only">
            <tr className="border-b border-edge">
              <th className="px-2 py-1.5 font-normal">Date</th>
              <th className="px-2 py-1.5 font-normal">What</th>
              <th className="px-2 py-1.5 text-right font-normal">Amount</th>
              <th className="px-2 py-1.5 font-normal">Note</th>
              <th className="px-2 py-1.5 text-right font-normal">Balance after</th>
            </tr>
          </thead>
          <tbody className="block @xl:table-row-group">
            {debtHistory(transactions).map((line) => (
              <DebtTableRow key={line.id} line={line} />
            ))}
          </tbody>
        </table>
      </ScrollArea>
    </div>
  )
}
