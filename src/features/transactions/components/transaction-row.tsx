import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { ListedTransaction } from '../logic/day-cards'
import { transactionStop } from '../logic/day-entries'
import { signedAmount } from '../logic/details'
import { quantityText } from '../logic/quantity-text'
import { rowDetails } from '../logic/row-details'
import { chooseTransaction } from '../utils/choose-transaction'
import { CategoryLabel } from './category-label'
import { FinishMark } from './finish-mark'
import { RefundMark } from './refund-mark'

interface TransactionRowProps {
  row: ListedTransaction
  look: CategoryLook | undefined
  itemName: string | undefined
  names: MarkerNames
  currency: CurrencyCode
  /** Set when all wallets are shown. */
  walletName: string | undefined
  chosen: boolean
  /** The line just entered in the add pane. */
  isNew: boolean
  /** The row is selected in the batch grid. */
  inGrid: boolean
  tabbable: boolean
}

export function TransactionRow({
  row,
  look,
  itemName,
  names,
  currency,
  walletName,
  chosen,
  isNew,
  inGrid,
  tabbable,
}: TransactionRowProps) {
  const productName = names.products.find(({ id }) => id === row.productId)?.name
  const details = rowDetails(row, {
    categoryName: itemName && look?.name,
    walletName,
    ...names,
  })
  return (
    <li>
      <button
        type="button"
        id={transactionStop(row.id)}
        aria-pressed={chosen}
        aria-current={isNew || undefined}
        data-in-grid={inGrid || undefined}
        tabIndex={tabbable ? 0 : -1}
        onClick={() => chooseTransaction(row.id)}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 py-1.5 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
          isNew && 'bg-notice-soft',
          inGrid && 'ring-2 ring-accent ring-inset',
        )}
      >
        <span className="min-w-0 font-semibold">
          <CategoryLabel
            look={look}
            size={32}
            title={productName ?? itemName}
            aside={quantityText(row, names.units)}
            details={details}
          />
        </span>
        <span className="grid justify-items-end">
          <span className="flex items-baseline gap-1.5">
            {row.refund === 1 && <RefundMark />}{' '}
            <span className={cn('tabular-nums', row.amount > 0 ? 'text-good' : 'text-danger')}>
              {signedAmount(row.amount, currency)}
            </span>
          </span>
          {row.toFinish === 1 && <FinishMark />}
        </span>
      </button>
    </li>
  )
}
