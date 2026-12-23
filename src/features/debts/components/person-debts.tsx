import { Link } from '@tanstack/react-router'
import { useRef } from 'react'
import type { DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import type { DebtTransaction } from '../logic/debt-history'
import type { PersonWithDebts } from '../logic/people-with-debts'
import type { SettleDraft } from '../logic/settle-form'
import { useOpenForm } from '../stores/open-form'
import { BalanceLine } from './balance-line'
import { DebtTable } from './debt-table'

interface PersonDebtsProps {
  person: PersonWithDebts
  /** In date and entering order. */
  transactions: DebtTransaction[]
  wallets: DebtWallet[]
  onSettle: (balance: Balance, draft: SettleDraft) => Promise<void>
  onOpenInPeople: () => void
}

export function PersonDebts({
  person,
  transactions,
  wallets,
  onSettle,
  onOpenInPeople,
}: PersonDebtsProps) {
  const { name, balances } = person
  const settled = new Set(
    transactions
      .map(({ currency }) => currency)
      .filter((currency) => balances.every((balance) => balance.currency !== currency)),
  )
  const headingRef = useRef<HTMLHeadingElement>(null)

  return (
    <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex items-baseline justify-between gap-3">
        {/* The pane starts here and not on the link, where a second Enter would leave the page. */}
        <h2 ref={headingRef} tabIndex={-1} className="min-w-0 text-lg font-bold wrap-anywhere">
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
          {balances.map((balance, index) => (
            <BalanceLine
              key={balance.currency}
              person={person}
              balance={balance}
              wallets={wallets}
              hasKeys={index === 0}
              onSettle={async (draft) => {
                await onSettle(balance, draft)
                useOpenForm.setState({ open: undefined })
                // The Settle button goes away once nothing is left.
                headingRef.current?.focus()
              }}
            />
          ))}
          {[...settled].map((currency) => (
            <li key={currency} className="text-muted">
              Nothing owed in {currency}
            </li>
          ))}
        </ul>
      )}
      {transactions.length > 0 && <DebtTable transactions={transactions} />}
    </div>
  )
}
