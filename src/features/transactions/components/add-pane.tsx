import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { transactionsByIdsQuery } from '@/db/transactions'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Pane } from '@/shared/panes/pane'
import { Kbd } from '@/shared/ui/kbd'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import { gridRows } from '../logic/grid-rows'
import { dayHeading, shiftDay } from '../logic/days'
import { useTransactions } from '../hooks/use-transactions'
import { useBatch } from '../stores/batch'
import { setDate, setWalletId } from '../utils/add-pane-settings'
import { swapSavedRows } from '../utils/edit-cell'
import { dateFieldId, focusBatch, focusQuickLine } from '../utils/grid-selection'
import { showAddPane } from '../utils/open-add'
import { BatchGrid } from './batch-grid'
import { QuickLine } from './quick-line'

interface AddPaneProps {
  /** Every wallet, archived ones too, because a batch row may sit in one. */
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number; archived: number }[]
  categories: { id: string; name: string; archived: number }[]
  items: { id: string; name: string }[]
  names: MarkerNames
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  looks: Map<string, CategoryLook>
  date: string
  walletId: string
  today: string
  text: string
  /** False while the details of a transaction show in its place. */
  adding: boolean
}

const card = 'rounded-xl border border-edge bg-surface px-3.5 py-2.5'

export function AddPane({
  wallets,
  categories,
  items,
  names,
  lastCategories,
  looks,
  date,
  walletId,
  today,
  text,
  adding,
}: AddPaneProps) {
  const ids = useBatch((state) => state.ids)
  const empty = useBatch((state) => state.empty)
  const found = useTransactions(
    transactionsByIdsQuery(
      ids.map((id) => empty[id]?.savedAs ?? id).filter((id) => !Object.hasOwn(empty, id)),
    ),
  )
  useEffect(() => swapSavedRows(found ?? []), [found])
  const batchRows = gridRows(ids, found ?? [], empty, { date, walletId })
  const rows = batchRows.filter((row) => row.saved)
  const wallet = wallets.find(({ id }) => id === walletId)!
  const outRows = rows.filter((row) => row.amount! < 0)
  const sameCurrency = outRows.filter(
    (row) => wallets.find(({ id }) => id === row.walletId)?.currency === wallet.currency,
  )
  const out = sameCurrency.reduce((sum, row) => sum - row.amount!, 0)
  const left = outRows.length - sameCurrency.length

  return (
    <div className="grid h-full grid-rows-[auto] content-start overflow-y-auto sm:grid-rows-[minmax(0,1fr)_auto] sm:overflow-visible">
      <Pane
        number={2}
        usable={adding}
        start={focusBatch}
        className="grid min-h-0 content-start sm:grid-rows-[auto_minmax(0,1fr)]"
      >
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] px-5 pt-4 pb-3">
          <div className={card}>
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <label htmlFor={dateFieldId}>Date for all</label>
              <span className="flex items-center gap-1">
                <Kbd shortcut="alt+[" />
                <Kbd shortcut="alt+]" />
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => void setDate(shiftDay(date, -1))}
                className="grid size-8 place-items-center rounded-ui border border-field hover:bg-tint"
              >
                <ChevronLeft size={14} aria-hidden />
              </button>
              <b className="flex-1 text-center text-lg">{dayHeading(date)}</b>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => void setDate(shiftDay(date, 1))}
                className="grid size-8 place-items-center rounded-ui border border-field hover:bg-tint"
              >
                <ChevronRight size={14} aria-hidden />
              </button>
            </div>
            <input
              id={dateFieldId}
              type="date"
              value={date}
              onChange={(event) => event.target.value && void setDate(event.target.value)}
              className="mt-2 w-[130px] rounded-ui border border-field bg-surface px-2"
            />
          </div>

          <div className={card}>
            <label htmlFor="wallet-for-all" className="text-xs text-muted">
              Wallet, unless changed on a line
            </label>
            <select
              id="wallet-for-all"
              value={walletId}
              onChange={(event) => void setWalletId(event.target.value)}
              className="mt-1 block w-full bg-transparent text-lg font-bold"
            >
              {wallets
                .filter(({ archived }) => !archived)
                .map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
            </select>
            <p className="mt-1 tabular-nums">
              Balance {formatAmount(wallet.balance, wallet.currency)} {wallet.currency}
            </p>
          </div>

          <div className="grid min-w-32 content-between rounded-xl border border-dashed border-field px-3.5 py-2.5">
            <span className="text-xs text-muted">This batch</span>
            <b className="text-lg">
              {rows.length}{' '}
              <span className="text-sm font-normal text-muted">
                {rows.length === 1 ? 'line' : 'lines'}
              </span>
            </b>
            <span className="tabular-nums">
              {formatAmount(out, wallet.currency)} {wallet.currency} out
            </span>
            {left > 0 && (
              <span className="text-xs text-muted">{left} in another currency, not counted</span>
            )}
          </div>
        </div>

        <BatchGrid
          today={today}
          date={date}
          rows={batchRows}
          looks={looks}
          items={items}
          names={names}
          categories={categories}
          wallets={wallets}
        />
      </Pane>

      <Pane number={3} usable={adding} start={focusQuickLine} open={showAddPane}>
        <QuickLine
          categories={categories.filter(({ archived }) => !archived)}
          wallets={wallets.filter(({ archived }) => !archived)}
          items={items}
          names={names}
          lastCategories={lastCategories}
          date={date}
          walletId={walletId}
          today={today}
          initialText={text}
        />
      </Pane>
    </div>
  )
}
