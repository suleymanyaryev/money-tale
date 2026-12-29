import { useEffect } from 'react'
import { categoriesQuery } from '@/db/categories'
import { debtTransactionsQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { BackToList } from '@/shared/panes/back-to-list'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { forgiveWithUndo } from '../utils/forgive-with-undo'
import { settleWithUndo } from '../utils/settle-with-undo'
import { PersonDebts } from './person-debts'
import { choosePerson } from '../utils/choose-person'
import { closeDebtForm } from '../utils/debt-form'

/** Give it a new `key` for each person. */
export function ChosenPerson({ person }: { person: PersonWithDebts }) {
  const transactions = useLiveQuery(debtTransactionsQuery(person.id))
  const wallets = useLiveQuery(walletsQuery)
  const categories = useLiveQuery(categoriesQuery)
  useEffect(() => closeDebtForm, [])

  return (
    <>
      <BackToList label="Debts" onClick={() => choosePerson(undefined)} />
      <PersonDebts
        person={person}
        transactions={transactions ?? []}
        wallets={wallets ?? []}
        categories={categories ?? []}
        onSettle={(balance, draft) => settleWithUndo(person, balance, draft)}
        onForgive={({ currency }, values) =>
          forgiveWithUndo(person.name, { personId: person.id, currency, ...values })
        }
      />
    </>
  )
}
