import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { MonthTransaction } from '../logic/day-cards'
import { signedAmount } from '../logic/details'
import type { MarkerNames } from '../logic/marker-text'
import { rowDetails } from '../logic/row-details'
import { CategoryLabel } from './category-label'
import { ListRow, type ListRowState } from './list-row'

interface TransferRowProps extends ListRowState {
  half: MonthTransaction
  look: CategoryLook | undefined
  names: MarkerNames
  wallets: Map<string, { name: string; currency: CurrencyCode }>
  /** All wallets are shown, so the row stands for both halves. */
  bothHalves: boolean
}

export function TransferRow({
  half,
  look,
  names,
  wallets,
  bothHalves,
  ...state
}: TransferRowProps) {
  const own = wallets.get(half.walletId)!
  const otherName = wallets.get(half.otherWalletId!)!.name
  const isOut = half.amount < 0
  const [from, to] = isOut ? [own.name, otherName] : [otherName, own.name]
  const oneSide = isOut ? `To ${to}` : `From ${from}`
  return (
    <ListRow id={half.id} {...state}>
      <span className="min-w-0 font-semibold">
        <CategoryLabel
          look={look}
          size={32}
          title={bothHalves ? `${from} → ${to}` : oneSide}
          details={rowDetails(half, { categoryName: undefined, walletName: undefined, ...names })}
        />
      </span>
      {bothHalves ? (
        <span className="tabular-nums">
          {formatAmount(Math.abs(half.amount), own.currency)} {own.currency}
        </span>
      ) : (
        <span className={cn('tabular-nums', isOut ? 'text-danger' : 'text-good')}>
          {signedAmount(half.amount, own.currency)}
        </span>
      )}
    </ListRow>
  )
}
