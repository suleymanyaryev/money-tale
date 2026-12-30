import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { categoriesQuery } from '@/db/categories'
import { ratesQuery } from '@/db/rates'
import { firstTransactionQuery, walletBalancesQuery } from '@/db/reports'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { FilterLine, goToTransaction } from '@/features/transactions'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { BackToList } from '@/shared/panes/back-to-list'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { CategoryDetail } from '../components/category-detail'
import { ChangeLists } from '../components/change-lists'
import { ForecastCard } from '../components/forecast-card'
import { TotalsCard } from '../components/totals-card'
import { PeriodControl } from '../components/period-control'
import { Verdict } from '../components/verdict'
import { WalletsCard } from '../components/wallets-card'
import { useLineToList } from '../hooks/use-line-to-list'
import { useReportFilters } from '../hooks/use-report-filters'
import { useReportRows } from '../hooks/use-report-rows'
import { chosenLook } from '../logic/chosen-look'
import { hasForecast, reportOf } from '../logic/report'
import { chartedMonths, isCurrentMonth, periodOf, periodTitle } from '../logic/report-period'
import { walletTotalsOf } from '../logic/wallet-totals'
import { chooseCategory } from '../utils/choose-category'
import { openMonth } from '../utils/open-month'

export function ReportsPage() {
  const today = useToday()
  const navigate = useNavigate()
  const search = useSearch({ from: '/reports' })
  const chosenKey = search.chosen
  const period = periodOf(search, today)
  const main = useMainCurrency()
  const categories = useLiveQuery(categoriesQuery)
  const look = chosenKey && categories ? chosenLook(chosenKey, categories) : undefined
  const { line, filters, isNarrowed, narrowTo } = useReportFilters(categories)
  const { rows, areBarsRead } = useReportRows(period, filters, look !== undefined)
  // Not narrowed: the usual counts the months since the profile began.
  const first = useLiveQuery(firstTransactionQuery)
  const balances = useLiveQuery(walletBalancesQuery)
  const rates = useLiveQuery(ratesQuery)
  const pageRef = useRef<HTMLElement>(null)
  const isRead = Boolean(rows && first)
  const { boxRef, toList } = useLineToList(isRead)
  // Without the categories the lists would show alone, and on a phone go again with the keyboard.
  if (!main || (chosenKey && !categories)) {
    return null
  }
  const chosen = look && {
    key: chosenKey!,
    side: look.side,
    areBarsRead,
  }
  const firstDate = first?.[0]?.date
  const dates = { ...period, today, firstDate }
  const report = isRead && rows ? reportOf(rows, dates, chosen) : undefined
  const walletTotals =
    // Only all time begins with the first transaction, and the others need not wait for it.
    balances && rates && (first || period.span !== 'all')
      ? walletTotalsOf(
          balances,
          { main: main.code, entries: rates },
          { months: chartedMonths(period, { today, firstDate }), today },
        )
      : undefined

  // Until the first date is read the card keeps its place, as most profiles have a month before.
  const hasForecastCard = first ? hasForecast(dates) : isCurrentMonth(period, today)
  const choose = (key: string | undefined) => chooseCategory(navigate, key)
  const chooseMonth = (month: string) => openMonth(navigate, month)

  return (
    <Panes entry={1}>
      {/* The category stands beside the lists and below the cards, which are of the first pane too.
          In a low window the lower row keeps its height, and the whole page scrolls. */}
      <ScrollArea
        className="h-full"
        contentClassName={cn(
          'lg:grid lg:h-full lg:grid-rows-[auto_minmax(20rem,1fr)]',
          look
            ? 'h-full lg:grid-cols-[minmax(0,1fr)_minmax(26rem,36%)]'
            : 'lg:grid-cols-[minmax(0,1fr)]',
        )}
      >
        {/* The page takes the keyboard itself, so Tab starts at its top. */}
        <Pane
          number={1}
          name="list"
          start={() => pageRef.current?.focus()}
          className={cn(
            'lg:col-span-full lg:row-span-full lg:grid lg:grid-cols-subgrid lg:grid-rows-subgrid',
            look && 'max-lg:hidden',
          )}
        >
          <section
            ref={pageRef}
            aria-label="Reports"
            tabIndex={-1}
            className="outline-none lg:col-span-full lg:row-span-full lg:grid lg:grid-cols-subgrid lg:grid-rows-subgrid"
          >
            <div className="lg:col-span-full">
              <header className="flex flex-wrap gap-x-5 gap-y-2 px-5 pt-3.5 pb-3">
                {/* As high as the field of the line, whose hint and chips are under it. */}
                <div className="flex min-h-9 flex-wrap items-center gap-x-5 gap-y-2 self-start">
                  <h1 className="text-xl font-bold">Reports</h1>
                  <PeriodControl period={period} />
                </div>
                <div className="w-full min-w-0 sm:ml-auto sm:max-w-md">
                  <FilterLine {...line} toList={toList} />
                </div>
              </header>
              <div className="grid gap-4 px-5 pb-4">
                <Verdict sentences={report?.verdict} currency={main.code} />
                <div className="grid gap-4 lg:auto-cols-fr lg:grid-flow-col">
                  <TotalsCard title={periodTitle(period)} report={report} currency={main.code} />
                  {hasForecastCard && (
                    <ForecastCard forecast={report?.forecast} currency={main.code} />
                  )}
                  {/* A total of wallets cannot be narrowed. */}
                  {!isNarrowed && (
                    <WalletsCard
                      totals={walletTotals}
                      shown={period.span === 'month' ? period.month : undefined}
                      currency={main.code}
                      onChooseMonth={chooseMonth}
                    />
                  )}
                </div>
              </div>
            </div>
            <ScrollArea
              ref={boxRef}
              role="region"
              aria-label="Categories"
              tabIndex={-1}
              className="border-edge lg:border-t lg:bg-sunk"
            >
              <ChangeLists
                report={report}
                currency={main.code}
                chosenKey={look && chosenKey}
                onChoose={choose}
              />
            </ScrollArea>
          </section>
        </Pane>

        {look && (
          <Pane
            number={2}
            name="category"
            start={(pane) => pane.querySelector('h2')?.focus()}
            // Over the border of the active first pane, which goes around the whole page.
            className="h-full min-h-0 min-w-0 border-edge bg-page lg:z-21 lg:col-start-2 lg:row-start-2 lg:border-t lg:border-l"
          >
            <ScrollArea
              key={chosenKey}
              role="region"
              aria-label="Category"
              className="h-full"
              contentClassName="px-5 pt-4 pb-20"
            >
              <BackToList label="Reports" onClick={() => choose(undefined)} />
              <CategoryDetail
                look={look}
                detail={report?.chosen}
                comparedTo={report?.comparedTo}
                isAllTime={period.span === 'all'}
                filtersKey={JSON.stringify(filters)}
                currency={main.code}
                onClose={() => choose(undefined)}
                onChooseMonth={chooseMonth}
                onNarrow={narrowTo}
                onOpenTransaction={(transaction) => void goToTransaction(navigate, transaction)}
              />
            </ScrollArea>
          </Pane>
        )}
      </ScrollArea>
    </Panes>
  )
}
