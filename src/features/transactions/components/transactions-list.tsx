import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { matchesShortcut } from '@/shared/commands/shortcut'
import type { CurrencyCode } from '@/shared/money/currencies'
import { usePaneStore } from '@/shared/panes/pane-moves'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { DayCard as DayCardData } from '../logic/day-cards'
import { listedId, listStops, receiptStop, transactionStop } from '../logic/day-entries'
import { matchesTotal } from '../logic/matches-total'
import { monthFlows } from '../logic/month-flows'
import { monthTabs, shiftMonth } from '../logic/months'
import { idsOfStop } from '../logic/selection'
import { usePlace } from '../hooks/use-place'
import { useSearchToList } from '../hooks/use-search-to-list'
import { useSelectAll } from '../hooks/use-select-all'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { chooseTransaction } from '../utils/choose-transaction'
import { enterDetails } from '../utils/details-selection'
import { focusList } from '../utils/focus-list'
import { foldReceipt } from '../utils/fold-receipt'
import {
  dropSelection,
  enterSelection,
  extendSelection,
  toggleSelected,
} from '../utils/select-rows'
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
        foldReceipt: typeof foldReceipt
      }
    | undefined
  /** False while the cards are still those of the search before. */
  isSettled: boolean
  /** The ids of the selected transactions. */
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

const onRow = (target: EventTarget): target is HTMLElement =>
  target instanceof HTMLElement && target.id.startsWith(transactionStop(''))

const onReceiptRow = () =>
  document.activeElement instanceof HTMLElement &&
  document.activeElement.id.startsWith(receiptStop(''))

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
  const boxRef = useRef<HTMLDivElement>(null)
  const currency = walletId ? allWallets.get(walletId)!.currency : mainCurrency
  const stops = listStops(entries)
  const chosenStop = chosenId && transactionStop(chosenId)
  const currentStop = receiptRow ? receiptStop(receiptRow) : chosenStop
  const { isListed, stepFrom } = usePlace(
    { key: matches?.key ?? `${month} ${walletId}`, stops, isSettled },
    { rowId: receiptRow ?? chosenTransferId ?? chosen, stop: currentStop },
  )
  const tabbableStop = isListed ? currentStop : stepFrom(1)
  // A row that goes to another day is drawn anew, also when all go together and keep their order.
  const order = rows.map(({ id, date }) => `${date} ${id}`).join(',')
  const gridRowShows = stops.includes(transactionStop(gridRowId ?? ''))
  const searchKey = matches?.key
  // The matches are not read yet, or it is not known whether there are any.
  const isFinding = matches && matches.found?.length !== 0
  useSearchToList(isSettled)
  useSelectAll(matches?.found ?? rows, isSettled)
  const idsOf = (stop: string) => idsOfStop({ rows, entries }, stop)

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

  function moveBy(step: 1 | -1, focused: string) {
    const stop = stepFrom(step, focused)
    if (stop === stops.at(-1)) {
      matches?.drawMore()
    }
    if (stop?.startsWith(transactionStop(''))) {
      chooseTransaction(stop.slice(transactionStop('').length))
    } else if (stop) {
      document.querySelector<HTMLElement>(`#${CSS.escape(stop)}`)?.focus()
    }
    return stop
  }

  /** Selects the row it leaves and the one it reaches. */
  function extendBy(step: 1 | -1, focused: string) {
    const reached = moveBy(step, focused)
    extendSelection(
      [isListed ? currentStop : focused, reached].flatMap((stop) => (stop ? idsOf(stop) : [])),
    )
  }

  /** Enter and the keys of the selection. Returns whether the key was one of them. */
  function onRowKey(event: KeyboardEvent) {
    if (tabbableStop && matchesShortcut(event, 'x')) {
      toggleSelected(idsOf(tabbableStop))
      return true
    }
    if (selection.size > 0 && matchesShortcut(event, 'escape')) {
      dropSelection()
      return true
    }
    if (onRow(event.target) && matchesShortcut(event, 'enter')) {
      if (selection.size > 0) {
        enterSelection()
      } else {
        enterDetails(event.target.id.slice(transactionStop('').length))
      }
      return true
    }
    return false
  }

  function onKeyDown(event: KeyboardEvent) {
    if ((event.target as HTMLElement).closest('select, search')) {
      return
    }
    const next = matchesShortcut(event, 'arrowdown') || matchesShortcut(event, 'j')
    const previous = matchesShortcut(event, 'arrowup') || matchesShortcut(event, 'k')
    if (next || previous) {
      const step = next ? 1 : -1
      ;(event.shiftKey ? extendBy : moveBy)(step, (event.target as HTMLElement).id)
    } else if (onRowKey(event)) {
      // It has done what the key is for.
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
      <div
        ref={boxRef}
        className="grid min-h-0 auto-rows-min content-start gap-2.5 overflow-auto px-3.5 pb-4"
      >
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
            onSelect={(stop) => toggleSelected(idsOf(stop))}
            adding={card.date === addingDate}
            onFold={matches?.foldReceipt ?? foldReceipt}
          />
        ))}
        {matches?.hasMore && <MoreMatches key={order} onReach={matches.drawMore} />}
      </div>
    </section>
  )
}
