import { MissingRates, type debtTotals } from '@/features/wallets'
import type { CurrencyCode } from '@/shared/money/currencies'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { PersonWithDebts } from '../logic/people-with-debts'
import { PeopleList } from './people-list'
import { TotalCard } from './total-card'

interface DebtsOverviewProps {
  people: PersonWithDebts[]
  totals: ReturnType<typeof debtTotals>
  mainCurrency: CurrencyCode
}

export function DebtsOverview({ people, totals, mainCurrency }: DebtsOverviewProps) {
  const { owedToYou, owedByYou, missing } = totals
  return (
    <ScrollArea
      role="region"
      aria-label="Debts"
      className="h-full border-edge bg-sunk lg:border-r"
      contentClassName="p-3.5"
    >
      <h1 className="text-xl font-bold">Debts</h1>
      <dl className="my-3 grid grid-cols-2 gap-2">
        <TotalCard title="Owed to you" minor={owedToYou} currency={mainCurrency} />
        <TotalCard
          title="Owed by you"
          minor={owedByYou}
          currency={mainCurrency}
          className={owedByYou > 0 ? 'text-danger' : undefined}
        />
      </dl>
      {missing.length > 0 && <MissingRates currencies={missing} />}
      <div className="mt-3">
        {people.length === 0 ? (
          <p className="rounded-xl border border-edge bg-surface px-4 py-10 text-center text-muted">
            Nobody owes you and you owe nobody.
          </p>
        ) : (
          <PeopleList people={people} />
        )}
      </div>
      <p className="mt-3 text-xs text-muted">
        A debt starts with a line such as <code>/debt @ali -500</code> in Transactions.
      </p>
    </ScrollArea>
  )
}
