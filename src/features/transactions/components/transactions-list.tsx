import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { matchesShortcut } from '@/shared/commands/shortcut'
import type { CurrencyCode } from '@/shared/money/currencies'
import { usePaneStore } from '@/shared/panes/pane-moves'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { DayCard as DayCardData } from '../logic/day-cards'
import { listStops, receiptStop, transactionStop } from '../logic/day-entries'
import { monthFlows } from '../logic/month-flows'
import { monthTabs, shiftMonth } from '../logic/months'
import { usePlace } from '../hooks/use-place'
import { useSearchToList } from '../hooks/use-search-to-list'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { chooseTransaction } from '../utils/choose-transaction'
import { enterDetails } from '../utils/details-selection'
import { focusList } from '../utils/focus-list'
import { AddButton } from './add-button'
import { DayCard } from './day-card'
import { ListHeader } from './list-header'
import { MonthFlowCard } from './month-flow-card'
import { MoreMatches } from './more-matches'

interface TransactionsListProps {
  searchLine: ReactNode
  /** Set while a search is on. The cards are then of the matches, and not of the month. */
  matches: { key: string; hasMore: boolean; drawMore: () => void } | undefined
  /** False while the cards are still those of the search before. */
  isSettled: boolean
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
  /** The date of the add pane, while it shows. */
  addingDate: string | undefined
  /** The line just entered in the add pane. */
  newId: string | undefined
}

const onRow = (target: EventTarget): target is HTMLElement =>
  target instanceof HTMLElement && target.id.startsWith(transactionStop(''))

const onReceiptRow = () =>
  document.activeElement instanceof HTMLElement &&
  document.activeElement.id.startsWith(receiptStop(''))

export function TransactionsList({
  searchLine,
  matches,
  isSettled,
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
  addingDate: dateOfAdding,
  newId: newRowId,
}: TransactionsListProps) {
  const rows = cards.flatMap((card) => card.rows)
  // One wallet's list may have the other half of a transfer than the one that was entered or chosen.
  const listedId = (id: string | undefined) =>
    id && (rows.find((row) => row.id === id || row.otherId === id)?.id ?? id)
  // The list of a month goes to what is being added. That of a search stays where the user is.
  const addingDate = matches ? undefined : dateOfAdding
  const newId = matches ? undefined : listedId(newRowId)
  const chosen = useList((state) => state.chosen)
  const chosenId = listedId(chosen)
  const receiptRow = useList((state) => state.receiptRow)
  const gridRowId = listedId(useGrid((state) => state.selected?.rowId))
  const boxRef = useRef<HTMLDivElement>(null)
  const currency = walletId ? allWallets.get(walletId)!.currency : mainCurrency
  const stops = cards.flatMap(({ entries }) => listStops(entries))
  const chosenStop = chosenId && transactionStop(chosenId)
  const currentStop = receiptRow ? receiptStop(receiptRow) : chosenStop
  const { isListed, stepFrom } = usePlace(
    { key: matches?.key ?? `${month} ${walletId}`, stops, isSettled },
    { rowId: receiptRow ?? chosen, stop: currentStop },
  )
  const tabbableStop = isListed ? currentStop : stepFrom(1)
  const flows = monthFlows(rows, !walletId)
  const order = rows.map((row) => row.id).join(',')
  const gridRowShows = stops.includes(transactionStop(gridRowId ?? ''))
  const searchKey = matches?.key
  useSearchToList(isSettled)

  useEffect(() => {
    boxRef.current!.scrollTop = 0
  }, [searchKey])

  useEffect(() => {
    // The row with the keyboard has left the list.
    if (document.activeElement === document.body && usePaneStore.getState().activeNumber === 1) {
      focusList()
    }
  }, [order])

  useEffect(() => {
    // Going from a line to a receipt's row brings the add pane back, which must not move the list.
    if (onReceiptRow()) {
      return
    }
    const box = boxRef.current
    const rowId = CSS.escape(transactionStop(newId ?? ''))
    const row = box?.querySelector(`#${rowId}`)
    // A new line is centred, so it never lands under the undo message at the bottom of the list.
    const target = row ?? box?.querySelector(`[data-day="${CSS.escape(addingDate ?? '')}"]`)
    target?.scrollIntoView({ block: row ? 'center' : 'start' })
  }, [addingDate, newId, month, order])

  useEffect(() => {
    if (onReceiptRow()) {
      return
    }
    const rowId = CSS.escape(transactionStop(gridRowId ?? ''))
    boxRef.current?.querySelector(`#${rowId}`)?.scrollIntoView({ block: 'nearest' })
  }, [gridRowId, gridRowShows])

  function moveBy(step: 1 | -1) {
    const stop = stepFrom(step)
    if (stop === stops.at(-1)) {
      matches?.drawMore()
    }
    if (stop?.startsWith(transactionStop(''))) {
      chooseTransaction(stop.slice(transactionStop('').length))
    } else if (stop) {
      document.querySelector<HTMLElement>(`#${CSS.escape(stop)}`)?.focus()
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if ((event.target as HTMLElement).closest('select, search')) {
      return
    }
    const next = matchesShortcut(event, 'arrowdown') || matchesShortcut(event, 'j')
    const previous = matchesShortcut(event, 'arrowup') || matchesShortcut(event, 'k')
    if (next || previous) {
      moveBy(next ? 1 : -1)
    } else if (onRow(event.target) && matchesShortcut(event, 'enter')) {
      enterDetails(event.target.id.slice(transactionStop('').length))
    } else if (matches && matchesShortcut(event, 'escape')) {
      onClearSearch()
    } else if (!matches && matchesShortcut(event, '[')) {
      useList.setState({ month: shiftMonth(month, -1) })
    } else if (!matches && matchesShortcut(event, ']')) {
      useList.setState({ month: shiftMonth(month, 1) })
    } else {
      return
    }
    event.preventDefault()
  }

  return (
    <section
      aria-label="Transactions"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2.5 border-edge bg-sunk pt-3.5 outline-none"
    >
      <h1 className="sr-only">Transactions</h1>
      <div className="grid gap-2.5 px-3.5">
        {searchLine}
        {matches ? (
          <div className="flex">
            <AddButton />
          </div>
        ) : (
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
      <div
        ref={boxRef}
        className="grid min-h-0 auto-rows-min content-start gap-2.5 overflow-auto px-3.5 pb-4"
      >
        {!matches && <MonthFlowCard {...flows} currency={currency} />}
        {cards.length === 0 && (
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
            adding={card.date === addingDate}
          />
        ))}
        {matches?.hasMore && <MoreMatches key={order} onReach={matches.drawMore} />}
      </div>
    </section>
  )
}
