import { useEffect, useRef, type KeyboardEvent } from 'react'
import { matchesShortcut } from '@/shared/commands/shortcut'
import { undoLatest } from '@/shared/undo/undo-store'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { CategoryLook } from '../logic/category-looks'
import type { DayCard as DayCardData } from '../logic/day-cards'
import { monthFlows } from '../logic/month-flows'
import { monthTabs, shiftMonth } from '../logic/months'
import { neighbour } from '../logic/neighbour'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { chooseTransaction } from '../utils/choose-transaction'
import { deleteWithUndo } from '../utils/delete-transaction'
import { enterDetails } from '../utils/details-selection'
import { openAdd } from '../utils/open-add'
import { DayCard } from './day-card'
import { ListHeader } from './list-header'
import { MonthFlowCard } from './month-flow-card'

interface TransactionsListProps {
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
  people: { id: string; name: string }[]
  events: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  month: string
  cards: DayCardData[]
  /** The date of the add pane, while it shows. */
  addingDate: string | undefined
  /** The line just entered in the add pane. */
  newId: string | undefined
}

const onRow = (target: EventTarget): target is HTMLElement =>
  target instanceof HTMLElement && target.id.startsWith('transaction-')

export function TransactionsList({
  today,
  wallets,
  allWallets,
  walletId,
  balance,
  missingRates,
  mainCurrency,
  looks,
  itemNames,
  people,
  events,
  tags,
  month,
  cards,
  addingDate,
  newId,
}: TransactionsListProps) {
  const chosenId = useList((state) => state.chosen)
  const paneOpen = useList((state) => state.paneOpen)
  const gridRowId = useGrid((state) => state.selected?.rowId)
  const boxRef = useRef<HTMLDivElement>(null)
  const currency = walletId ? allWallets.get(walletId)!.currency : mainCurrency
  const rows = cards.flatMap((card) => card.rows)
  const ids = rows.map((row) => row.id)
  const tabbableId = chosenId && ids.includes(chosenId) ? chosenId : ids[0]
  const flows = monthFlows(rows, !walletId)
  const order = ids.join(',')

  useEffect(() => {
    const box = boxRef.current
    const rowId = CSS.escape(`transaction-${newId}`)
    const row = box?.querySelector(`#${rowId}`)
    // A new line is centred, so it never lands under the undo message at the bottom of the list.
    const target = row ?? box?.querySelector(`[data-day="${CSS.escape(addingDate ?? '')}"]`)
    target?.scrollIntoView({ block: row ? 'center' : 'start' })
  }, [addingDate, newId, month, order])

  useEffect(() => {
    const rowId = CSS.escape(`transaction-${gridRowId}`)
    boxRef.current?.querySelector(`#${rowId}`)?.scrollIntoView({ block: 'nearest' })
  }, [gridRowId])

  function deleteChosen() {
    if (!chosenId || !ids.includes(chosenId)) {
      return
    }
    // The cursor moves off the row before it goes, so the keys keep working.
    const after = neighbour(ids, chosenId, 1)
    const target = after === chosenId ? neighbour(ids, chosenId, -1) : after
    if (target === chosenId) {
      openAdd()
    } else {
      chooseTransaction(target!)
    }
    void deleteWithUndo(chosenId)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLSelectElement) {
      return
    }
    const next = matchesShortcut(event, 'arrowdown') || matchesShortcut(event, 'j')
    const previous = matchesShortcut(event, 'arrowup') || matchesShortcut(event, 'k')
    if (next || previous) {
      const id = neighbour(ids, chosenId, next ? 1 : -1)
      if (id) {
        chooseTransaction(id)
      }
    } else if (
      onRow(event.target) &&
      ['enter', 'l', 'arrowright'].some((key) => matchesShortcut(event, key))
    ) {
      enterDetails(event.target.id.slice('transaction-'.length))
    } else if (matchesShortcut(event, 'd')) {
      deleteChosen()
    } else if (matchesShortcut(event, 'u')) {
      void undoLatest()
    } else if (matchesShortcut(event, '[')) {
      useList.setState({ month: shiftMonth(month, -1) })
    } else if (matchesShortcut(event, ']')) {
      useList.setState({ month: shiftMonth(month, 1) })
    } else {
      return
    }
    // The section shortcuts of the app must not see the keys the list owns.
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <section
      aria-label="Transactions"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className={cn(
        'grid min-h-0 outline-none grid-rows-[auto_minmax(0,1fr)] gap-2.5 border-edge bg-sunk pt-3.5',
        paneOpen && 'hidden lg:grid',
      )}
    >
      <h1 className="sr-only">Transactions</h1>
      <ListHeader
        wallets={wallets}
        walletId={walletId}
        balance={balance}
        currency={currency}
        missingRates={missingRates}
        months={monthTabs(today)}
        month={month}
      />
      <div
        ref={boxRef}
        className="grid min-h-0 auto-rows-min content-start gap-2.5 overflow-auto px-3.5 pb-4"
      >
        <MonthFlowCard {...flows} currency={currency} />
        {cards.length === 0 && (
          <p className="py-10 text-center text-muted">No transactions this month.</p>
        )}
        {cards.map((card) => (
          <DayCard
            key={card.date}
            card={card}
            looks={looks}
            itemNames={itemNames}
            people={people}
            events={events}
            tags={tags}
            wallets={allWallets}
            currency={currency}
            showWallet={!walletId}
            chosenId={chosenId}
            newId={newId}
            gridRowId={gridRowId}
            tabbableId={tabbableId}
            adding={card.date === addingDate}
          />
        ))}
      </div>
    </section>
  )
}
