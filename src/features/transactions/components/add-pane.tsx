import { useEffect } from 'react'
import { receiptLinesQuery } from '@/db/receipts'
import { transactionsWithTransferPartsQuery } from '@/db/transfers'
import { useLiveAnswer } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Pane } from '@/shared/panes/pane'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import { gridRows, receiptRows } from '../logic/grid-rows'
import type { RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import type { LastUsed } from '../logic/filled-by-name'
import type { OpenReceipt } from '../logic/slip'
import { useTransactions, withLinkIds } from '../hooks/use-transactions'
import { useEntered } from '../stores/entered'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { shownScan, useScanQueue } from '../stores/scan-queue'
import { swapSavedRows } from '../utils/edit-cell'
import { focusEntered, focusQuickLine } from '../utils/grid-selection'
import { showAddPane } from '../utils/open-add'
import { showRowsTab } from '../utils/photo-tab'
import { settleReceipt } from '../utils/receipt-actions'
import { runWaitingKeys } from '../utils/run-waiting-keys'
import { EnteredGrid } from './entered-grid'
import { ClosedReceipts } from './closed-receipts'
import { FailedScanCard } from './failed-scan-card'
import { QuickLine } from './quick-line'
import { Slip } from './slip'
import { TopRow } from './top-row'

interface AddPaneProps {
  /** Every wallet, archived ones too, because an entered row may sit in one. */
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number; archived: number }[]
  categories: { id: string; name: string; kind: 'expense' | 'income' | null; archived: number }[]
  items: Named[]
  names: MarkerNames
  lastUsed: LastUsed
  rates: RateList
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
  lastUsed,
  rates,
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
  const ids = useEntered((state) => state.ids)
  const empty = useEntered((state) => state.empty)
  const stored = ids.map((id) => empty[id]?.savedAs ?? id).filter((id) => !Object.hasOwn(empty, id))
  const answered = useTransactions(transactionsWithTransferPartsQuery(stored))
  // With no row to read there is nothing to wait for, and a total that came late would move Clear.
  const found = stored.length > 0 ? answered : []
  const linesAnswer = useLiveAnswer(receiptLinesQuery(receipt?.id ?? ''))
  // Until the lines of a newly opened receipt are read, those of the one before are still here.
  const lines = linesAnswer.isCurrent ? linesAnswer.rows?.map((row) => withLinkIds(row)) : undefined
  // The query the grid shows decides, so a row is swapped only for one that is there.
  const shown = receipt ? lines : found
  useEffect(() => swapSavedRows(shown ?? []), [shown])
  const top = receipt ?? { date, walletId }
  const scan = useScanQueue(shownScan)
  const failed = scan?.state === 'failed' ? scan : undefined
  // A receipt gets its id with its first line, and its lines are asked for again. Its rows that are
  // not saved yet stay meanwhile, so that an open cell keeps what is typed.
  const drawn = shown ?? (receipt && ids.some((id) => empty[id]?.onReceipt) ? [] : undefined)
  // Undefined until they are read: no rows would say that nothing was entered.
  const rows =
    drawn &&
    (receipt ? receiptRows(receipt.id, ids, drawn, empty, top) : gridRows(ids, drawn, empty, top))
  // "Repeat the last row" may not take the last of only a part of them.
  const allRows = shown && rows
  useEffect(() => runWaitingKeys(receipt, allRows, today), [receipt, allRows, switchTo, today])

  return (
    // eslint-disable-next-line no-restricted-syntax -- It scrolls only on a phone, with the bar of the browser.
    <div className="@container/pane grid h-full grid-rows-[auto] content-start overflow-y-auto sm:grid-rows-[minmax(0,1fr)_auto] sm:overflow-visible">
      <Pane
        number={2}
        name="add"
        usable={adding}
        start={focusEntered}
        open={showRowsTab}
        className={cn(
          'grid content-start sm:min-h-0',
          failed ? 'sm:grid-rows-[auto_auto_minmax(0,1fr)]' : 'sm:grid-rows-[auto_minmax(0,1fr)]',
          // By the pane and not the window, as the sidebar may be folded. Only styles change, so a
          // field being typed in keeps its text and the focus.
          receipt &&
            'lg:@min-[1000px]/pane:grid-cols-[250px_minmax(0,1fr)] lg:@min-[1000px]/pane:grid-rows-[minmax(0,1fr)]',
          receipt && failed && 'lg:@min-[1000px]/pane:grid-rows-[auto_minmax(0,1fr)]',
        )}
      >
        {failed && (
          <FailedScanCard
            scan={failed}
            top={{ date, walletId }}
            className={cn(receipt && 'mb-3 lg:@min-[1000px]/pane:col-span-2')}
          />
        )}
        {receipt ? (
          <Slip
            receipt={receipt}
            lines={drawn}
            today={today}
            wallets={wallets}
            names={names}
            rates={rates}
          />
        ) : (
          <div>
            <TopRow
              wallets={wallets}
              date={date}
              walletId={walletId}
              rows={rows?.filter(({ saved }) => saved)}
            />
            <ClosedReceipts shops={names.shops} wallets={wallets} />
          </div>
        )}

        <EnteredGrid
          today={today}
          date={top.date}
          walletId={top.walletId}
          onReceipt={receipt !== undefined}
          rows={rows}
          looks={looks}
          items={items}
          names={names}
          lastUsed={lastUsed}
          categories={categories}
          wallets={wallets}
          rates={rates}
        />
      </Pane>

      <Pane number={3} name="quick line" usable={adding} start={focusQuickLine} open={showAddPane}>
        <QuickLine
          categories={categories.filter(({ archived }) => !archived)}
          wallets={wallets}
          items={items}
          names={names}
          lastUsed={lastUsed}
          rates={rates}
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
