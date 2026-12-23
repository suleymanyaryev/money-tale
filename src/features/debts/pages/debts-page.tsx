import { ArrowLeft } from 'lucide-react'
import { debtBalancesQuery } from '@/db/debts'
import { ratesValidOnQuery } from '@/db/rates'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { debtTotals } from '@/features/wallets'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { ChosenPerson } from '../components/chosen-person'
import { DebtsOverview } from '../components/debts-overview'
import { peopleWithDebts } from '../logic/people-with-debts'
import { useChosenPerson } from '../stores/chosen-person'

export function DebtsPage() {
  const balances = useLiveQuery(debtBalancesQuery)
  const today = useToday()
  const rates = useLiveQuery(ratesValidOnQuery(today))
  const main = useMainCurrency()
  const chosenId = useChosenPerson((state) => state.chosen)
  if (!balances || !rates || !main) {
    return null
  }

  const people = peopleWithDebts(balances)
  const person = people.find(({ id }) => id === chosenId)

  return (
    <Panes entry={1}>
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
              <>
                <Button
                  data-phone-back
                  className="mb-4 lg:hidden"
                  onClick={() => useChosenPerson.setState({ chosen: undefined })}
                >
                  <ArrowLeft size={14} aria-hidden /> Debts
                </Button>
                <ChosenPerson key={person.id} person={person} />
              </>
            ) : (
              'Choose a person.'
            )}
          </section>
        </Pane>
      </div>
    </Panes>
  )
}
