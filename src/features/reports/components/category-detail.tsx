import { X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { signedWhole } from '@/shared/money/amount-text'
import { formatWhole } from '@/shared/money/money'
import { arrowRow } from '@/shared/panes/list-panes'
import { changeColor, moreIsOn } from '../logic/change-color'
import type { ChosenReport } from '../logic/chosen'
import type { ChosenLook } from '../logic/chosen-look'
import { changeOf, type ComparedTo } from '../logic/compared'
import { comparisonWords } from '../logic/comparison-words'
import type { ReportRow } from '../logic/report'
import { CategoryMark } from './category-mark'
import { ChosenTransactionRow } from './chosen-transaction-row'
import { DetailList } from './detail-list'
import { MonthBars } from './month-bars'
import { ShareList } from './share-list'

interface CategoryDetailProps {
  look: ChosenLook
  /** Undefined until the read has answered. */
  detail: ChosenReport | undefined
  comparedTo: ComparedTo | undefined
  /** All time has no bars, and its transactions say their year. */
  isAllTime: boolean
  /** The filters of the report, as one text. */
  filtersKey: string
  currency: CurrencyCode
  onClose: () => void
  onChooseMonth: (month: string) => void
  onOpenTransaction: (transaction: ReportRow) => void
  /** Narrows the report to an item or a shop. */
  onNarrow: (field: 'item' | 'shop', id: string) => void
}

const rowId = (stop: string) => `report-${stop}`

/** What is behind the amount of a category. Give it a new `key` for each one. */
export function CategoryDetail({
  look: { name, icon, color, side },
  detail,
  comparedTo,
  isAllTime,
  filtersKey,
  currency,
  onClose,
  onChooseMonth,
  onOpenTransaction,
  onNarrow,
}: CategoryDetailProps) {
  // While another month is read the chart stays, as it can hold the keyboard and each bar says its
  // own month. Under other filters its bars are no longer true. The lists stay unseen, so that the
  // pane does not scroll up and a row keeps the keyboard.
  const [last, setLast] = useState(detail)
  if (detail && detail !== last) {
    setLast(detail)
  }
  const [read, setRead] = useState({ bars: detail?.bars, filtersKey })
  if (filtersKey !== read.filtersKey || (detail?.bars && detail.bars !== read.bars)) {
    setRead({ bars: detail?.bars, filtersKey })
  }
  // The row the keyboard was on last.
  const [at, setAt] = useState<string>()

  const change = detail && changeOf(detail)
  const words = comparedTo && comparisonWords(comparedTo)
  const { items = [], shops = [], transactions = [] } = last ?? {}
  // The three lists are walked as one, and are one Tab stop.
  const stops = [
    ...items.map(({ id }) => `item-${id}`),
    ...shops.map(({ id }) => `shop-${id}`),
    ...transactions.map(({ id }) => `transaction-${id}`),
  ]
  const tabbable = at !== undefined && stops.includes(at) ? at : stops[0]

  function walk(event: KeyboardEvent, index: number) {
    const next = arrowRow(event, stops, index)
    if (next) {
      document.querySelector<HTMLElement>(`#${CSS.escape(rowId(next))}`)?.focus()
    }
  }
  const rowOf = (stop: string) => ({
    id: rowId(stop),
    tabbable: stop === tabbable,
    onFocus: () => setAt(stop),
    onKeyDown: (event: KeyboardEvent) => walk(event, stops.indexOf(stop)),
  })

  return (
    <div className="@container grid gap-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* The pane starts here, and down goes on to its lists. */}
          <h2
            tabIndex={-1}
            onKeyDown={(event) => walk(event, -1)}
            className="-mx-1.5 flex items-center gap-2 rounded-ui px-1.5 text-lg font-bold"
          >
            <CategoryMark icon={icon} color={color} size={24} />
            <span className="min-w-0 wrap-anywhere">{name}</span>
          </h2>
          <p className="mt-1 flex min-h-[1lh] flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
            {detail && (
              <b className="text-lg leading-none">{formatWhole(detail.amount, currency)}</b>
            )}{' '}
            {detail?.before !== undefined && change && words && (
              <>
                <span className="text-muted">
                  {words.beside} {formatWhole(detail.before, currency)}
                  {words.upTo && ` ${words.upTo}`}
                </span>{' '}
                <b className={cn(changeColor(change, moreIsOn(side)))}>
                  {signedWhole(change.by, currency)}
                </b>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close the category"
          onClick={onClose}
          className="grid size-7 shrink-0 place-content-center rounded-full text-muted hover:bg-tint max-lg:hidden"
        >
          <X size={16} aria-hidden />
        </button>
      </header>
      {!isAllTime && (
        <MonthBars name={name} bars={read.bars} currency={currency} onChooseMonth={onChooseMonth} />
      )}
      {/* Not `invisible`, which would take the keyboard from a row. */}
      <div className={cn('grid gap-5', !detail && 'pointer-events-none opacity-0')}>
        {(items.length > 0 || shops.length > 0) && (
          <div className="grid items-start gap-x-6 gap-y-5 @sm:auto-cols-fr @sm:grid-flow-col">
            <ShareList
              title="Items"
              shares={items}
              currency={currency}
              rowOf={({ id }) => rowOf(`item-${id}`)}
              onNarrow={(id) => onNarrow('item', id)}
            />
            <ShareList
              title="Shops"
              shares={shops}
              currency={currency}
              rowOf={({ id }) => rowOf(`shop-${id}`)}
              onNarrow={(id) => onNarrow('shop', id)}
            />
          </div>
        )}
        {transactions.length > 0 && (
          <DetailList title="Transactions" count={transactions.length}>
            {transactions.map((transaction) => (
              <li key={transaction.id} className="border-t border-edge first:border-0">
                <ChosenTransactionRow
                  transaction={transaction}
                  hasYear={isAllTime}
                  onOpen={() => onOpenTransaction(transaction)}
                  {...rowOf(`transaction-${transaction.id}`)}
                />
              </li>
            ))}
          </DetailList>
        )}
      </div>
    </div>
  )
}
