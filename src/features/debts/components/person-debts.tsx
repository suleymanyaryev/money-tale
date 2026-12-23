import { Link } from '@tanstack/react-router'
import type { DebtTransaction } from '../logic/debt-history'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { BalanceLine } from './balance-line'
import { DebtTable } from './debt-table'

interface PersonDebtsProps {
  person: PersonWithDebts
  /** In date and entering order. */
  transactions: DebtTransaction[]
  onOpenInPeople: () => void
}

export function PersonDebts({
  person: { name, balances },
  transactions,
  onOpenInPeople,
}: PersonDebtsProps) {
  return (
    <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex items-baseline justify-between gap-3">
        {/* The pane starts here and not on the link, where a second Enter would leave the page. */}
        <h2 tabIndex={-1} className="min-w-0 text-lg font-bold wrap-anywhere">
          {name}
        </h2>
        <Link
          to="/lists/people"
          onClick={onOpenInPeople}
          className="shrink-0 text-sm text-anchor underline"
        >
          Open in People
        </Link>
      </div>
      {balances.length === 0 ? (
        <p className="text-muted">Nothing owed</p>
      ) : (
        <ul aria-label="Balances" className="grid gap-2">
          {balances.map((balance) => (
            <BalanceLine key={balance.currency} name={name} balance={balance} />
          ))}
        </ul>
      )}
      {transactions.length > 0 && <DebtTable transactions={transactions} />}
    </div>
  )
}
