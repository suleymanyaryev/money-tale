import type { ReactNode } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { ScrollArea } from '@/shared/ui/scroll-area'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { DayCard as DayCardData } from '../logic/day-cards'
import { listedId, listStops, receiptStop, transactionStop } from '../logic/day-entries'
import { matchesTotal } from '../logic/matches-total'
import { monthFlows } from '../logic/month-flows'
import { monthTabs } from '../logic/months'
import { idsOfStop, stopsBetween } from '../logic/selection'
import { useListKeys } from '../hooks/use-list-keys'
import { useListScroll } from '../hooks/use-list-scroll'
import { useSelectAll } from '../hooks/use-select-all'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { setReceiptUnfolded } from '../utils/fold-receipt'
import { noteFocus } from '../utils/focus-list'
import { extendSelection, toggleSelected } from '../utils/select-rows'
import { DayCard } from './day-card'
import { FlowCard } from './flow-card'
import { ListHeader } from './list-header'
import { MatchesTotal } from './matches-total'
import { MoreMatches } from './more-matches'

interface TransactionsListProps {
  searchLine: ReactNode
  /** Set while a search is on. The cards are then of the matches, and not of the month. */
  matches:
    | {
        key: string
        /** All of them, also those not drawn. Undefined until the first answer. */
        found: ({ id: string } & Parameters<typeof matchesTotal>[0][number])[] | undefined
        hasMore: boolean
        drawMore: () => void
        setReceiptUnfolded: typeof setReceiptUnfolded
      }
    | undefined
  /** False while the cards are still those of the search before. */
  isSettled: boolean
  selection: Set<string>
  onClearSearch: () => void
  today: string
  /** The wallets to choose from, active ones. */
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number }[]
  /** Every wallet, archived ones too, because a row may sit in one. */
  allWallets: Map<string, { name: string; currency: CurrencyCode }>
  /** The wallet the list shows, or all wallets when undefined. */
  walletId: string | undefined
  balance: number
  missingRates: string[]
  mainCurrency: CurrencyCode
  looks: Map<string, CategoryLook>
  itemNames: Map<string, string>
  names: MarkerNames
  month: string
  cards: DayCardData[]
  /** Of the chosen transaction, when it is a part of a transfer. */
  chosenTransferId: string | undefined
  /** The date of the add pane, while it shows. */
  addingDate: string | undefined
  /** The line just entered in the add pane. */
  newId: string | undefined
}

export function TransactionsList({
  searchLine,
  matches,
  isSettled,
  selection,
  onClearSearch,
  today,
  wallets,
  allWallets,
  walletId,
  balance,
  missingRates,
  mainCurrency,
  looks,
  itemNames,
  names,
  month,
  cards,
  chosenTransferId,
  addingDate: dateOfAdding,
  newId: newRowId,
}: TransactionsListProps) {
  const rows = cards.flatMap((card) => card.rows)
  const entries = cards.flatMap((card) => card.entries)
  // The list may have another row of a transfer than the one that was entered or chosen.
  const shownId = (id: string | undefined) => id && listedId(entries, id)
  // The list of a month goes to what is being added. That of a search stays where the user is.
  const addingDate = matches ? undefined : dateOfAdding
  const newId = matches ? undefined : shownId(newRowId)
  const chosen = useList((state) => state.chosen)
  const chosenId = shownId(chosen)
  const receiptRow = useList((state) => state.receiptRow)
  const gridRowId = shownId(useGrid((state) => state.selected?.rowId))
  const currency = walletId ? allWallets.get(walletId)!.currency : mainCurrency
  const stops = listStops(entries)
  const chosenStop = chosenId && transactionStop(chosenId)
  const currentStop = receiptRow ? receiptStop(receiptRow) : chosenStop
  // A row that goes to another day is drawn anew, also when all go together and keep their order.
  const order = rows.map(({ id, date }) => `${date} ${id}`).join(',')
  // The matches are not read yet, or it is not known whether there are any.
  const isFinding = matches && matches.found?.length !== 0
  useSelectAll(matches?.found ?? rows, isSettled)
  const idsOf = (stop: string) => idsOfStop({ rows, entries }, stop)
  const { tabbableStop, onKeyDown } = useListKeys({
    key: matches?.key ?? `${month} ${walletId}`,
    stops,
    order,
    isSettled,
    current: { rowId: receiptRow ?? chosenTransferId ?? chosen, stop: currentStop },
    idsOf,
    isSelecting: selection.size > 0,
    month,
    search: matches && { drawMore: matches.drawMore, clear: onClearSearch },
  })

  function rangeStart() {
    const { lastStop } = useSelection.getState()
    if (lastStop && stops.includes(lastStop)) {
      return lastStop
    }
    // The row that was last has left, and the one after it is where the keyboard comes to.
    return chosen ? tabbableStop : undefined
  }

  function select(stop: string, isRange: boolean) {
    if (isRange) {
      extendSelection(stopsBetween(stops, rangeStart() ?? stop, stop).flatMap((one) => idsOf(one)))
    } else {
      toggleSelected(idsOf(stop))
    }
    useSelection.setState({ lastStop: stop })
  }

  const boxRef = useListScroll({
    searchKey: matches?.key,
    month,
    order,
    stops,
    newId,
    addingDate,
    gridRowId,
  })

  return (
    <section
      aria-label="Transactions"
      tabIndex={-1}
      onFocus={(event) => noteFocus(event.target)}
      onKeyDown={onKeyDown}
      className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2.5 border-edge bg-sunk pt-3.5 outline-none"
    >
      <h1 className="sr-only">Transactions</h1>
      <div className="grid gap-2.5 px-3.5">
        {searchLine}
        {matches?.found && (
          <MatchesTotal {...matchesTotal(matches.found, !walletId)} currency={currency} />
        )}
        {!matches && (
          <ListHeader
            wallets={wallets}
            walletId={walletId}
            balance={balance}
            currency={currency}
            missingRates={missingRates}
            months={monthTabs(today)}
            month={month}
          />
        )}
      </div>
      <ScrollArea ref={boxRef} contentClassName="grid gap-2.5 px-3.5 pb-4">
        {!matches && (
          <FlowCard
            title="Month flows"
            names={['Inflow', 'Outflow']}
            {...monthFlows(rows, !walletId)}
            currency={currency}
          />
        )}
        {cards.length === 0 && !isFinding && (
          <p className="py-10 text-center text-muted">
            {matches ? 'Nothing matches.' : 'No transactions this month.'}
          </p>
        )}
        {cards.map((card) => (
          <DayCard
            key={card.date}
            card={card}
            looks={looks}
            itemNames={itemNames}
            names={names}
            wallets={allWallets}
            currency={currency}
            showWallet={!walletId}
            chosenId={chosenId}
            newId={newId}
            gridRowId={gridRowId}
            tabbableStop={tabbableStop}
            selection={selection}
            onSelect={select}
            adding={card.date === addingDate}
            onFold={matches?.setReceiptUnfolded ?? setReceiptUnfolded}
          />
        ))}
        {matches?.hasMore && <MoreMatches key={order} onReach={matches.drawMore} />}
      </ScrollArea>
    </section>
  )
}
