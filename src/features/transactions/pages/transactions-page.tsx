import { useEffect } from 'react'
import { categoriesQuery } from '@/db/categories'
import { eventsQuery } from '@/db/events'
import { itemsQuery } from '@/db/items'
import { peopleQuery } from '@/db/people'
import { productsQuery } from '@/db/products'
import { ratesQuery } from '@/db/rates'
import { openReceiptQuery } from '@/db/receipts'
import { shopsQuery } from '@/db/shops'
import { tagsQuery } from '@/db/tags'
import {
  lastCategoryOfItemsQuery,
  lastCategoryOfProductsQuery,
  lastUnitOfItemsQuery,
  transactionsOfMonthQuery,
} from '@/db/transaction-queries'
import { transactionsWithTransferPartsQuery } from '@/db/transfers'
import { unitsQuery } from '@/db/units'
import { useLiveAnswer, useLiveQuery } from '@/db/use-live-query'
import { walletsQuery } from '@/db/wallets'
import { useMainCurrency } from '@/features/currencies'
import { walletsTotal } from '@/features/wallets'
import { useToday } from '@/shared/date/use-today'
import { cn } from '@/shared/lib/cn'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { placeMessageHere } from '@/shared/undo/undo-store'
import { AddPane } from '../components/add-pane'
import { AdvancedSearchPane } from '../components/advanced-search-pane'
import { BackToList } from '../components/back-to-list'
import { ChosenPane } from '../components/chosen-pane'
import { ListHeader } from '../components/list-header'
import { SearchLine } from '../components/search-line'
import { SelectionBar } from '../components/selection-bar'
import { SelectionPane } from '../components/selection-pane'
import { TransactionsList } from '../components/transactions-list'
import { withPaths } from '../logic/told-apart'
import { categoryLooks } from '../logic/category-looks'
import { dayCards } from '../logic/day-cards'
import { enteringWalletId } from '../logic/entering-wallet'
import { monthTabs } from '../logic/months'
import { entryPane, rightPane } from '../logic/right-pane'
import { useAddPaneSettings } from '../hooks/use-add-pane-settings'
import { useForgetChosen } from '../hooks/use-forget-chosen'
import { useReceipts } from '../hooks/use-receipts'
import { useSelected } from '../hooks/use-selected'
import { useTransactionSearch } from '../hooks/use-transaction-search'
import { useTransactions, withLinkIds } from '../hooks/use-transactions'
import { useEntered } from '../stores/entered'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { leaveEnteringPlace } from '../utils/entering-visit'
import { leaveSearch, startList } from '../utils/open-search'

export function TransactionsPage() {
  // Going to another page leaves the entering place.
  useEffect(() => () => void leaveEnteringPlace(), [])
  const today = useToday()
  const wallets = useLiveQuery(walletsQuery)
  const categories = useLiveQuery(categoriesQuery)
  const items = useLiveQuery(itemsQuery)
  const products = useLiveQuery(productsQuery)
  const people = useLiveQuery(peopleQuery)
  const tags = useLiveQuery(tagsQuery)
  const events = useLiveQuery(eventsQuery)
  const shops = useLiveQuery(shopsQuery)
  const units = useLiveQuery(unitsQuery)
  const lastCategoryRows = useLiveQuery(lastCategoryOfItemsQuery)
  const lastProductCategoryRows = useLiveQuery(lastCategoryOfProductsQuery)
  const lastUnitRows = useLiveQuery(lastUnitOfItemsQuery)
  const listedRates = useLiveQuery(ratesQuery)
  const main = useMainCurrency()
  const remembered = useAddPaneSettings()
  const openReceipt = useTransactions(openReceiptQuery)
  const receipt = openReceipt?.[0]
  const date = remembered?.date ?? today
  const enteringDate = receipt?.date ?? date
  const listMonth = useList((state) => state.month)
  const chosenId = useList((state) => state.chosen)
  const unfolded = useList((state) => state.unfolded)
  const searchFormOpen = useList((state) => state.searchFormOpen)
  const paneOpen = useList((state) => state.paneOpen)
  const newSingleId = useEntered((state) => state.ids.at(-1))
  const newLineId = useEntered((state) => state.newLine)
  const newId = receipt ? newLineId : newSingleId
  const month = listMonth ?? enteringDate.slice(0, 7)
  const shownWallet = wallets?.find(
    ({ id, archived }) => id === remembered?.listWalletId && !archived,
  )
  const ofMonth = useLiveAnswer(transactionsOfMonthQuery(month, shownWallet?.id))
  const rows = ofMonth.rows?.map((row) => withLinkIds(row))
  const chosenRows = useTransactions(transactionsWithTransferPartsQuery(chosenId ? [chosenId] : []))

  const lists = {
    category: categories ?? [],
    item: items ?? [],
    person: people ?? [],
    tag: tags ?? [],
    event: events ?? [],
    shop: shops ?? [],
    wallet: wallets ?? [],
  }
  const areListsRead = [wallets, categories, items, people, tags, events, shops].every(Boolean)
  const { matches, filters, starting, edit, applied, editApplied, clear } = useTransactionSearch(
    lists,
    shownWallet?.id,
    areListsRead,
  )
  const searchHasKeyboard = useSearchLine((state) => state.focus || state.toList)

  const listed = {
    key: matches?.key ?? `${month} ${shownWallet?.id}`,
    rows: matches ? matches.found : rows,
    isSettled: matches?.isSettled ?? ofMonth.isCurrent,
  }
  const selected = useSelected(listed.rows, listed.key)
  useForgetChosen(
    chosenRows?.find(({ id }) => id === chosenId),
    listed,
  )

  const chosenReceiptId = chosenRows?.[0]?.receiptId
  const chosenReceipts = useReceipts(chosenReceiptId ? [chosenReceiptId] : [])

  if (
    !wallets ||
    !categories ||
    !items ||
    !products ||
    !people ||
    !tags ||
    !events ||
    !shops ||
    !units ||
    !lastCategoryRows ||
    !lastProductCategoryRows ||
    !lastUnitRows ||
    !listedRates ||
    !main ||
    !rows ||
    !chosenRows ||
    !openReceipt ||
    !remembered
  ) {
    return null
  }

  const names = { people, tags, events, shops, units, products }

  const rateList = { main: main.code, entries: listedRates }

  const active = wallets.filter(({ archived }) => !archived)
  const walletId = enteringWalletId(active, remembered.walletId)
  const typedCategories = withPaths(categories)
  const looks = categoryLooks(typedCategories)
  const itemNames = new Map(items.map(({ id, name }) => [id, name]))
  const lastUsed = {
    lastCategories: Object.fromEntries(
      lastCategoryRows.map(({ itemId, categoryId }) => [itemId, categoryId]),
    ),
    lastProductCategories: Object.fromEntries(
      lastProductCategoryRows.map(({ productId, categoryId }) => [productId, categoryId]),
    ),
    lastUnits: Object.fromEntries(lastUnitRows.map(({ itemId, unitId }) => [itemId, unitId])),
  }
  const walletsById = new Map(wallets.map((candidate) => [candidate.id, candidate]))
  const { total, missing } = walletsTotal(wallets, rateList, today)
  // The rows of the last choice stay until the new ones are read, so no row means none chosen.
  const chosen = chosenId ? chosenRows[0] : undefined
  const shows = rightPane({
    searchFormOpen,
    isSelecting: selected.length > 0,
    hasChosen: chosen !== undefined,
  })
  const adding = shows === 'add'
  const list = matches ?? { rows, walletId: shownWallet?.id }

  return (
    // With nothing chosen to come back to, the day's entering starts in the quick line.
    <Panes entry={searchHasKeyboard ? 1 : entryPane[shows]}>
      <div className="grid h-full lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[370px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
        {/*
        The undo message sits under the list at laptop width, so it never covers the quick line.
        On a phone the list may be hidden, so there the place is fixed above the bottom bar.
      */}
        <div className="contents min-h-0 lg:grid lg:grid-rows-[minmax(0,1fr)_auto] lg:border-r lg:border-edge lg:bg-sunk">
          <Pane
            number={1}
            name="list"
            start={startList}
            className={cn('grid min-h-0', paneOpen && 'hidden lg:grid')}
          >
            <TransactionsList
              header={
                <ListHeader
                  wallets={active}
                  walletId={shownWallet?.id}
                  searchLine={
                    <SearchLine
                      filters={filters}
                      starting={starting}
                      lists={lists}
                      edit={(next, left) => void edit(next, left)}
                      clear={clear}
                    />
                  }
                  isSearching={matches !== undefined}
                  balance={shownWallet ? shownWallet.balance : total}
                  currency={shownWallet?.currency ?? main.code}
                  missingRates={shownWallet ? [] : missing}
                  months={monthTabs(today)}
                  month={month}
                />
              }
              selectionBar={
                <SelectionBar
                  rows={selected}
                  walletId={list.walletId}
                  wallets={walletsById}
                  mainCurrency={main.code}
                />
              }
              matches={matches}
              isSettled={listed.isSettled}
              selection={new Set(selected.map(({ id }) => id))}
              onClearSearch={() => {
                clear()
                leaveSearch()
              }}
              allWallets={walletsById}
              walletId={list.walletId}
              mainCurrency={main.code}
              looks={looks}
              itemNames={itemNames}
              names={names}
              month={month}
              cards={dayCards(list.rows, today, !list.walletId, {
                openId: receipt?.id ?? undefined,
                unfolded: matches?.unfolded ?? unfolded,
                startUnfolded: matches !== undefined,
              })}
              chosenTransferId={
                chosenRows.find(({ id }) => id === chosenId)?.transferId ?? undefined
              }
              addingDate={chosen ? undefined : enteringDate}
              newId={chosen ? undefined : newId}
            />
          </Pane>
          <div
            ref={placeMessageHere}
            className="fixed inset-x-4 bottom-18 z-30 mx-auto max-w-md lg:static lg:mx-0 lg:max-w-none lg:px-3.5 lg:pb-3.5"
          />
        </div>
        <section
          aria-label="Add"
          className={cn('min-h-0 min-w-0', adding ? !paneOpen && 'hidden lg:block' : 'hidden')}
        >
          <div className="flex h-full flex-col">
            {adding && <BackToList onBack={() => void leaveEnteringPlace()} />}
            <div className="min-h-0 flex-1">
              {walletId ? (
                <AddPane
                  wallets={wallets}
                  categories={typedCategories}
                  items={items}
                  names={names}
                  lastUsed={lastUsed}
                  rates={rateList}
                  looks={looks}
                  date={date}
                  walletId={walletId}
                  receipt={receipt}
                  today={today}
                  text={remembered.text}
                  adding={adding}
                />
              ) : (
                <p className="grid h-full place-content-center text-muted">
                  Add a wallet to enter transactions.
                </p>
              )}
            </div>
          </div>
        </section>
        {shows === 'advanced search' && (
          <AdvancedSearchPane
            filters={applied}
            lists={lists}
            edit={(next) => void editApplied(next)}
            onClear={clear}
          />
        )}
        {shows === 'selection' && (
          <SelectionPane
            rows={selected}
            walletId={list.walletId}
            wallets={walletsById}
            mainCurrency={main.code}
            lists={lists}
          />
        )}
        {shows === 'details' && (
          <ChosenPane
            rows={chosenRows}
            receipt={chosenReceipts?.[0]}
            today={today}
            looks={looks}
            items={items}
            names={names}
            lastUsed={lastUsed}
            categories={typedCategories}
            wallets={wallets}
            rates={rateList}
          />
        )}
      </div>
    </Panes>
  )
}
