import { transferCategory } from '@/shared/category/built-in-categories'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { DayCard as DayCardData, ListedTransaction } from '../logic/day-cards'
import { receiptStop, transactionStop } from '../logic/day-entries'
import { DebtRow } from './debt-row'
import { ReceiptRow } from './receipt-row'
import { TransactionRow } from './transaction-row'
import { TransferRow } from './transfer-row'
import { isDebt } from '../logic/is-debt'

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
  /** The row selected in the grid. */
  gridRowId: string | undefined
  /** The element id of the row that Tab stops on. */
  tabbableStop: string | undefined
  /** The ids of the selected transactions. */
  selection: Set<string>
  /** The rows have checkboxes. */
  isSelecting: boolean
  /** On a phone, while selecting. */
  selectsOnTap: boolean
  onSelect: (stop: string, isRange: boolean) => void
  /** The day the add pane enters lines on. */
  adding: boolean
  onFold: (receiptId: string, unfolded: boolean) => void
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
  selection,
  isSelecting,
  selectsOnTap,
  onSelect,
  adding,
  onFold,
}: DayCardProps) {
  const stateOf = (id: string) => ({
    chosen: id === chosenId,
    isNew: id === newId,
    inGrid: id === gridRowId,
    tabbable: transactionStop(id) === tabbableStop,
    selected: isSelecting ? selection.has(id) : undefined,
    onSelect: (isRange: boolean) => onSelect(transactionStop(id), isRange),
    selectsOnTap,
  })

  function selectedOf(lines: ListedTransaction[]) {
    const count = lines.filter(({ id }) => selection.has(id)).length
    return count > 0 && count < lines.length ? 'some' : count > 0
  }

  function transactionRow(row: ListedTransaction) {
    const wallet = wallets.get(row.walletId)!
    const props = {
      row,
      look: row.categoryId ? looks.get(row.categoryId) : undefined,
      names,
      currency: wallet.currency,
      walletName: showWallet ? wallet.name : undefined,
      ...stateOf(row.id),
    }
    return isDebt(row) ? (
      <DebtRow key={row.id} {...props} />
    ) : (
      <TransactionRow
        key={row.id}
        itemName={row.itemId ? itemNames.get(row.itemId) : undefined}
        {...props}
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
      <ul className="rounded-b-[inherit] pb-1">
        {card.entries.map((entry) => {
          if (entry.kind === 'transaction') {
            return transactionRow(entry.row)
          }
          if (entry.kind === 'transfer') {
            return (
              <TransferRow
                key={entry.half.id}
                half={entry.half}
                fee={entry.fee}
                look={looks.get(transferCategory.id)}
                names={names}
                wallets={wallets}
                bothHalves={showWallet}
                {...stateOf(entry.half.id)}
              />
            )
          }
          return (
            <ReceiptRow
              key={entry.id}
              receipt={entry}
              shops={names.shops}
              currency={currency}
              tabbable={receiptStop(entry.id) === tabbableStop}
              selected={isSelecting ? selectedOf(entry.lines) : undefined}
              onSelect={(isRange) => onSelect(receiptStop(entry.id), isRange)}
              onFold={onFold}
            >
              {entry.lines.map((row) => transactionRow(row))}
            </ReceiptRow>
          )
        })}
      </ul>
    </section>
  )
}
