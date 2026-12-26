import { debtBalancesQuery } from '@/db/debts'
import { peopleQuery } from '@/db/people'
import { ratesQuery } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { debtTotals } from '@/features/wallets'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { ChosenPerson } from '../components/chosen-person'
import { DebtsOverview } from '../components/debts-overview'
import { peopleWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'

export function DebtsPage() {
  const balances = useLiveQuery(debtBalancesQuery)
  const everyone = useLiveQuery(peopleQuery)
  const today = useToday()
  const listedRates = useLiveQuery(ratesQuery)
  const main = useMainCurrency()
  const chosenId = useChosenPerson((state) => state.chosen)
  if (!balances || !everyone || !listedRates || !main) {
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
          name="list"
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', person && 'hidden lg:block')}
        >
          <DebtsOverview
            people={people}
            totals={debtTotals(balances, { main: main.code, entries: listedRates }, today)}
            mainCurrency={main.code}
          />
        </Pane>

        <Pane
          number={2}
          name="form"
          usable={person !== undefined}
          start={(pane) => pane.querySelector('h2')?.focus()}
          className={cn('min-h-0 min-w-0', !person && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Person"
            className="h-full"
            contentClassName={cn(
              'p-5 lg:p-8',
              !person && 'grid min-h-full place-content-center text-muted',
            )}
          >
            {person ? <ChosenPerson key={person.id} person={person} /> : 'Choose a person.'}
          </ScrollArea>
        </Pane>
      </div>
    </Panes>
  )
}
