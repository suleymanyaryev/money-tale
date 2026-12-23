import { useId } from 'react'
import { debtHistory, type DebtTransaction } from '../logic/debt-history'
import { DebtTableRow } from './debt-table-row'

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
              <th className="px-2 py-1.5 font-normal">Date</th>
              <th className="px-2 py-1.5 font-normal">What</th>
              <th className="px-2 py-1.5 text-right font-normal">Amount</th>
              <th className="px-2 py-1.5 font-normal">Note</th>
              <th className="px-2 py-1.5 text-right font-normal">Balance after</th>
            </tr>
          </thead>
          <tbody>
            {debtHistory(transactions).map((line) => (
              <DebtTableRow key={line.id} line={line} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
