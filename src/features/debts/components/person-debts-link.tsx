import { Link } from '@tanstack/react-router'
import { debtBalancesQuery, debtTransactionsQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { balanceWords } from '../logic/balance-words'
import { personDebtsKey } from '../logic/person-debts-key'
import { useChosenPerson } from '../stores/chosen-person'

/** For the pane of a person on another page. Nothing for a person with no debt transaction. */
export function PersonDebtsLink({ personId }: { personId: string }) {
  const transactions = useLiveQuery(debtTransactionsQuery(personId))
  const allBalances = useLiveQuery(debtBalancesQuery)
  const isShown = allBalances !== undefined && Boolean(transactions?.length)
  const ref = useButtonCommand<HTMLAnchorElement>(personDebtsKey, isShown)
  if (!isShown) {
    return null
  }

  const balances = allBalances.filter((balance) => balance.personId === personId)
  return (
    <Link
      ref={ref}
      to="/debts"
      onClick={() => useChosenPerson.setState({ chosen: personId })}
      className="relative grid gap-0.5 rounded-xl border border-edge bg-surface px-3 py-2 text-sm text-anchor tabular-nums underline"
    >
      {balances.length === 0
        ? 'Nothing owed'
        : balances.map((balance) => <span key={balance.currency}>{balanceWords(balance)}</span>)}
      <KeyPill command={personDebtsKey.id} />
    </Link>
  )
}
