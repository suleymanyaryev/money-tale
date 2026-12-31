import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { ListedTransaction } from '../logic/day-cards'
import { signedAmount } from '@/shared/money/amount-text'
import { quantityText } from '@/shared/quantity/quantity'
import { rowDetails } from '../logic/row-details'
import { CategoryLabel } from './category-label'
import { FinishMark } from './finish-mark'
import { ListRow, type ListRowState } from './list-row'
import { RefundMark } from './refund-mark'

interface TransactionRowProps extends ListRowState {
  row: ListedTransaction
  look: CategoryLook | undefined
  itemName: string | undefined
  names: MarkerNames
  currency: CurrencyCode
  /** Set when all wallets are shown. */
  walletName: string | undefined
}

export function TransactionRow({
  row,
  look,
  itemName,
  names,
  currency,
  walletName,
  ...state
}: TransactionRowProps) {
  const productName = names.products.find(({ id }) => id === row.productId)?.name
  const details = rowDetails(row, {
    categoryName: itemName && look && [look.name, look.parent].filter(Boolean).join(' · '),
    walletName,
    ...names,
  })
  return (
    <ListRow id={row.id} {...state}>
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
    </ListRow>
  )
}
