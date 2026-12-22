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
  const other = wallets.get(half.otherWalletId!)!
  const isOut = half.amount < 0
  const [from, to] = isOut ? [own.name, other.name] : [other.name, own.name]
  const sides = [{ amount: half.amount, currency: own.currency }]
  if (bothHalves && own.currency !== other.currency) {
    sides.push({ amount: half.otherAmount!, currency: other.currency })
  }
  const isPlain = bothHalves && sides.length === 1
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
      {isPlain ? (
        <span className="tabular-nums">
          {formatAmount(Math.abs(half.amount), own.currency)} {own.currency}
        </span>
      ) : (
        <span className="grid justify-items-end tabular-nums">
          {sides
            .toSorted((a, b) => a.amount - b.amount)
            .map(({ amount, currency }) => (
              <span key={currency} className={amount < 0 ? 'text-danger' : 'text-good'}>
                {signedAmount(amount, currency)}
              </span>
            ))}
        </span>
      )}
    </ListRow>
  )
}
