import { ArrowLeft } from 'lucide-react'
import { debtTransactionsQuery } from '@/db/debts'
import { useLiveQuery } from '@/db/use-live-query'
import { Button } from '@/shared/ui/button'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'
import { PersonDebts } from './person-debts'

interface ChosenPersonProps {
  person: PersonWithDebts
  onOpenInPeople: () => void
}

/** Give it a new `key` for each person. */
export function ChosenPerson({ person, onOpenInPeople }: ChosenPersonProps) {
  const transactions = useLiveQuery(debtTransactionsQuery(person.id))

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
        onOpenInPeople={onOpenInPeople}
      />
    </>
  )
}
