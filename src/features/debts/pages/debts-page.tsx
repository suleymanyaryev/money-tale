import { debtBalancesQuery } from '@/db/debts'
import { peopleQuery } from '@/db/people'
import { ratesValidOnQuery } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { debtTotals } from '@/features/wallets'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ChosenPerson } from '../components/chosen-person'
import { DebtsOverview } from '../components/debts-overview'
import { peopleWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'

interface DebtsPageProps {
  /** The route gives it, because the People tab already imports this feature. */
  onOpenInPeople: (personId: string) => void
}

export function DebtsPage({ onOpenInPeople }: DebtsPageProps) {
  const balances = useLiveQuery(debtBalancesQuery)
  const everyone = useLiveQuery(peopleQuery)
  const today = useToday()
  const rates = useLiveQuery(ratesValidOnQuery(today))
  const main = useMainCurrency()
  const chosenId = useChosenPerson((state) => state.chosen)
  if (!balances || !everyone || !rates || !main) {
    return null
  }

  const people = peopleWithDebts(balances)
  const listed = people.find(({ id }) => id === chosenId)
  const unlisted = everyone.find(({ id }) => id === chosenId)
  // The People tab also opens a person whose balances are all zero.
  const person = listed ?? (unlisted && { ...unlisted, balances: [] })

  return (
    <Panes entry={person && !listed ? 2 : 1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', person && 'hidden lg:block')}
        >
          <DebtsOverview
            people={people}
            totals={debtTotals(balances, rates, main.code)}
            mainCurrency={main.code}
          />
        </Pane>

        <Pane
          number={2}
          usable={person !== undefined}
          start={(pane) => pane.querySelector('h2')?.focus()}
          className={cn('min-h-0 min-w-0', !person && 'hidden lg:block')}
        >
          <section
            aria-label="Person"
            className={cn(
              'h-full overflow-auto p-5 lg:p-8',
              !person && 'grid place-content-center text-muted',
            )}
          >
            {person ? (
              <ChosenPerson
                key={person.id}
                person={person}
                onOpenInPeople={() => onOpenInPeople(person.id)}
              />
            ) : (
              'Choose a person.'
            )}
          </section>
        </Pane>
      </div>
    </Panes>
  )
}
