import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { categoriesQuery } from '@/db/categories'
import { debtTransactionsQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { Button } from '@/shared/ui/button'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'
import { useOpenForm } from '../stores/open-form'
import { forgiveWithUndo } from '../utils/forgive-with-undo'
import { settleWithUndo } from '../utils/settle-with-undo'
import { PersonDebts } from './person-debts'

interface ChosenPersonProps {
  person: PersonWithDebts
  onOpenInPeople: () => void
}

/** Give it a new `key` for each person. */
export function ChosenPerson({ person, onOpenInPeople }: ChosenPersonProps) {
  const transactions = useLiveQuery(debtTransactionsQuery(person.id))
  const wallets = useLiveQuery(walletsQuery)
  const categories = useLiveQuery(categoriesQuery)
  useEffect(() => () => useOpenForm.setState({ open: undefined }), [])

  return (
    <>
      <Button
        data-phone-back
        className="mb-4 lg:hidden"
        onClick={() => useChosenPerson.setState({ chosen: undefined })}
      >
        <ArrowLeft size={14} aria-hidden /> Debts
      </Button>
      <PersonDebts
        person={person}
        transactions={transactions ?? []}
        wallets={wallets ?? []}
        categories={categories ?? []}
        onSettle={(balance, draft) => settleWithUndo(person, balance, draft)}
        onForgive={({ currency }, values) =>
          forgiveWithUndo(person.name, { personId: person.id, currency, ...values })
        }
        onOpenInPeople={onOpenInPeople}
      />
    </>
  )
}
