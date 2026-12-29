import { Link } from '@tanstack/react-router'
import { useRef } from 'react'
import type { StoredCategory } from '@/features/categories'
import { KeyPill } from '@/shared/commands/key-pill'
import type { DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import type { DebtTransaction } from '../logic/debt-history'
import type { ForgiveValues } from '../logic/forgive-form'
import type { PersonWithDebts } from '../logic/people-with-debts'
import type { SettleDraft } from '../logic/settle-form'
import { BalanceLine } from './balance-line'
import { DebtTable } from './debt-table'
import { closeDebtForm } from '../utils/debt-form'

interface PersonDebtsProps {
  person: PersonWithDebts
  /** In date and entering order. */
  transactions: DebtTransaction[]
  /** Undefined until they are read. */
  wallets: DebtWallet[] | undefined
  categories: StoredCategory[]
  onSettle: (balance: Balance, draft: SettleDraft) => Promise<void>
  onForgive: (balance: Balance, values: ForgiveValues) => Promise<void>
}

export function PersonDebts({
  person,
  transactions,
  wallets,
  categories,
  onSettle,
  onForgive,
}: PersonDebtsProps) {
  const { id, name, balances } = person
  const settled = new Set(
    transactions
      .map(({ currency }) => currency)
      .filter((currency) => balances.every((balance) => balance.currency !== currency)),
  )
  const headingRef = useRef<HTMLHeadingElement>(null)

  const closeForm = () => {
    closeDebtForm()
    // The buttons of the balance go away once nothing is left.
    headingRef.current?.focus()
  }

  return (
    <div className="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex items-baseline justify-between gap-3">
        {/* The pane starts here and not on the link, where a second Enter would leave the page. */}
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="-mx-1.5 -my-0.5 min-w-0 rounded-ui px-1.5 py-0.5 text-lg font-bold wrap-anywhere"
        >
          {name}
        </h2>
        <Link
          to="/lists/people"
          search={{ person: id }}
          className="relative shrink-0 text-sm text-anchor underline"
        >
          Open in People <KeyPill command="open-in-people" />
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
              categories={categories}
              hasKeys={index === 0}
              onSettle={async (draft) => {
                await onSettle(balance, draft)
                closeForm()
              }}
              onForgive={async (values) => {
                await onForgive(balance, values)
                closeForm()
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
