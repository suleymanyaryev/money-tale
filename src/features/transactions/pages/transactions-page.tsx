import { categoriesQuery } from '@/db/categories'
import { transactionsOfMonthQuery } from '@/db/transactions'
import { useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useMainCurrency } from '@/features/currencies'
import { useToday } from '@/shared/date/use-today'
import { AddPane } from '../components/add-pane'
import { DayCard } from '../components/day-card'
import { categoryLooks } from '../logic/category-looks'
import { dayCards } from '../logic/day-cards'
import { useAddPane } from '../stores/add-pane'

export function TransactionsPage() {
  const today = useToday()
  const wallets = useLiveQuery(walletsQuery)
  const categories = useLiveQuery(categoriesQuery)
  const main = useMainCurrency()
  const date = useAddPane((state) => state.date) ?? today
  const wallet = useAddPane((state) => state.walletId)
  const month = useLiveQuery(transactionsOfMonthQuery(date.slice(0, 7)))
  if (!wallets || !categories || !main || !month) {
    return null
  }

  const active = wallets.filter(({ archived }) => !archived)
  // A remembered wallet that is archived or gone falls back to the first active one.
  const walletId = active.find(({ id }) => id === wallet)?.id ?? active[0]?.id
  const looks = categoryLooks(categories)
  const currencyOf = (id: string) => wallets.find((candidate) => candidate.id === id)!.currency

  return (
    <div className="grid h-full lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[370px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
      <section
        aria-label="Transactions"
        className="grid min-h-0 content-start gap-2.5 overflow-auto border-edge bg-sunk p-3.5 lg:border-r"
      >
        <h1 className="text-xl font-bold">Transactions</h1>
        {month.length === 0 && (
          <p className="py-10 text-center text-muted">No transactions this month.</p>
        )}
        {dayCards(month, today).map((card) => (
          <DayCard
            key={card.date}
            card={card}
            looks={looks}
            currencyOf={currencyOf}
            mainCurrency={main.code}
          />
        ))}
      </section>
      <section aria-label="Add" className="min-h-0 min-w-0">
        {walletId ? (
          <AddPane
            wallets={wallets}
            categories={categories}
            looks={looks}
            date={date}
            walletId={walletId}
            today={today}
          />
        ) : (
          <p className="grid h-full place-content-center text-muted">
            Add a wallet to enter transactions.
          </p>
        )}
      </section>
    </div>
  )
}
