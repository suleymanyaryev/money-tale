import { useEffect } from 'react'
import { receiptLinesQuery } from '@/db/receipts'
import { transactionsByIdsQuery } from '@/db/transactions'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Pane } from '@/shared/panes/pane'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import { gridRows, receiptRows } from '../logic/grid-rows'
import type { OpenReceipt } from '../logic/slip'
import { useTransactions } from '../hooks/use-transactions'
import { useBatch } from '../stores/batch'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { swapSavedRows } from '../utils/edit-cell'
import { focusBatch, focusQuickLine } from '../utils/grid-selection'
import { showAddPane } from '../utils/open-add'
import { settleReceipt } from '../utils/receipt-actions'
import { runWaitingKeys } from '../utils/run-waiting-keys'
import { BatchCards } from './batch-cards'
import { BatchGrid } from './batch-grid'
import { ClosedReceipts } from './closed-receipts'
import { QuickLine } from './quick-line'
import { Slip } from './slip'

interface AddPaneProps {
  /** Every wallet, archived ones too, because a batch row may sit in one. */
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number; archived: number }[]
  categories: { id: string; name: string; archived: number }[]
  items: { id: string; name: string }[]
  names: MarkerNames
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The category last used with each product, by product id. */
  lastProductCategories: Record<string, string>
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
  looks: Map<string, CategoryLook>
  /** The date and wallet for single lines, kept while a receipt is open. */
  date: string
  walletId: string
  receipt: OpenReceipt | undefined
  today: string
  text: string
  /** False while the details of a transaction show in its place. */
  adding: boolean
}

export function AddPane({
  wallets,
  categories,
  items,
  names,
  lastCategories,
  lastProductCategories,
  lastUnits,
  looks,
  date,
  walletId,
  receipt,
  today,
  text,
  adding,
}: AddPaneProps) {
  const switchTo = useReceiptSwitch((state) => state.to)
  const headerChanges = useReceiptSwitch((state) => state.header)
  useEffect(() => settleReceipt(receipt), [headerChanges, receipt, switchTo])
  const ids = useBatch((state) => state.ids)
  const empty = useBatch((state) => state.empty)
  const found = useTransactions(
    transactionsByIdsQuery(
      ids.map((id) => empty[id]?.savedAs ?? id).filter((id) => !Object.hasOwn(empty, id)),
    ),
  )
  const lines = useTransactions(receiptLinesQuery(receipt?.id ?? ''))
  // The query the grid shows decides, so a row is swapped only for one that is there.
  const shown = receipt ? lines : found
  useEffect(() => swapSavedRows(shown ?? []), [shown])
  // Until the lines of a newly opened receipt are read, those of the one before are still here.
  const receiptLines = (lines ?? []).filter(({ receiptId }) => receiptId === receipt?.id)
  const top = receipt ?? { date, walletId }
  const rows = receipt
    ? receiptRows(receipt.id, ids, lines ?? [], empty, top)
    : gridRows(ids, found ?? [], empty, top)
  useEffect(() => runWaitingKeys(receipt, rows, today), [receipt, rows, switchTo, today])

  return (
    <div className="grid h-full grid-rows-[auto] content-start overflow-y-auto sm:grid-rows-[minmax(0,1fr)_auto] sm:overflow-visible">
      <Pane
        number={2}
        usable={adding}
        start={focusBatch}
        className={cn(
          'grid sm:min-h-0',
          receipt
            ? 'sm:grid-cols-[250px_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)]'
            : 'content-start sm:grid-rows-[auto_minmax(0,1fr)]',
        )}
      >
        {receipt ? (
          <Slip
            receipt={receipt}
            lines={receiptLines}
            today={today}
            wallets={wallets}
            names={names}
          />
        ) : (
          <div>
            <BatchCards
              wallets={wallets}
              date={date}
              walletId={walletId}
              rows={rows.filter(({ saved }) => saved)}
            />
            <ClosedReceipts shops={names.shops} wallets={wallets} />
          </div>
        )}

        <BatchGrid
          today={today}
          date={top.date}
          onReceipt={receipt !== undefined}
          rows={rows}
          looks={looks}
          items={items}
          names={names}
          lastUsed={{ lastCategories, lastProductCategories, lastUnits }}
          categories={categories}
          wallets={wallets}
        />
      </Pane>

      <Pane number={3} usable={adding} start={focusQuickLine} open={showAddPane}>
        <QuickLine
          categories={categories.filter(({ archived }) => !archived)}
          wallets={wallets}
          items={items}
          names={names}
          lastCategories={lastCategories}
          lastProductCategories={lastProductCategories}
          lastUnits={lastUnits}
          date={top.date}
          walletId={top.walletId}
          receipt={receipt}
          today={today}
          initialText={text}
        />
      </Pane>
    </div>
  )
}
