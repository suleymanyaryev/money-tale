import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { DayCard as DayCardData, ListedTransaction } from '../logic/day-cards'
import { receiptStop, transactionStop } from '../logic/day-entries'
import { ReceiptRow } from './receipt-row'
import { TransactionRow } from './transaction-row'

interface DayCardProps {
  card: DayCardData
  looks: Map<string, CategoryLook>
  itemNames: Map<string, string>
  names: MarkerNames
  wallets: Map<string, { name: string; currency: CurrencyCode }>
  /** The currency of the day's total. */
  currency: CurrencyCode
  /** Set when all wallets are shown, and each row names its wallet. */
  showWallet: boolean
  chosenId: string | undefined
  newId: string | undefined
  /** The row selected in the batch grid. */
  gridRowId: string | undefined
  /** The element id of the row that Tab stops on. */
  tabbableStop: string | undefined
  /** The day the add pane enters lines on. */
  adding: boolean
}

export function DayCard({
  card,
  looks,
  itemNames,
  names,
  wallets,
  currency,
  showWallet,
  chosenId,
  newId,
  gridRowId,
  tabbableStop,
  adding,
}: DayCardProps) {
  function transactionRow(row: ListedTransaction) {
    const wallet = wallets.get(row.walletId)!
    return (
      <TransactionRow
        key={row.id}
        row={row}
        look={row.categoryId ? looks.get(row.categoryId) : undefined}
        itemName={row.itemId ? itemNames.get(row.itemId) : undefined}
        names={names}
        currency={wallet.currency}
        walletName={showWallet ? wallet.name : undefined}
        chosen={row.id === chosenId}
        isNew={row.id === newId}
        inGrid={row.id === gridRowId}
        tabbable={transactionStop(row.id) === tabbableStop}
      />
    )
  }

  return (
    <section
      aria-label={`${card.title} ${card.day} ${card.monthYear}`}
      data-day={card.date}
      className={cn(
        'shrink-0 overflow-hidden rounded-xl border bg-surface',
        adding ? 'border-accent/60' : 'border-edge',
      )}
    >
      <div className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 pt-2.5 pb-1.5">
        <span className="text-center text-[27px] leading-none font-semibold tabular-nums">
          {card.day}
        </span>
        <span className="text-xs leading-snug">
          <b className="block text-sm">{card.title}</b>
          <span className="text-muted">{card.monthYear}</span>
        </span>
        <span className="font-semibold tabular-nums">
          {formatAmount(card.total, currency)} {currency}
        </span>
      </div>
      <ul className="pb-1">
        {card.entries.map((entry) =>
          entry.kind === 'receipt' ? (
            <ReceiptRow
              key={entry.id}
              receipt={entry}
              shops={names.shops}
              currency={currency}
              tabbable={receiptStop(entry.id) === tabbableStop}
            >
              {entry.lines.map((row) => transactionRow(row))}
            </ReceiptRow>
          ) : (
            transactionRow(entry.row)
          ),
        )}
      </ul>
    </section>
  )
}
