import type { CategoryLook } from '../logic/category-looks'
import type { MonthTransaction } from '../logic/day-cards'
import { signedAmount, unsignedAmount } from '@/shared/money/amount-text'
import type { MarkerNames } from '../logic/marker-text'
import { rowDetails } from '../logic/row-details'
import type { Wallet } from '../logic/wallet'
import { CategoryLabel } from './category-label'
import { ListRow, type ListRowState } from './list-row'

interface TransferRowProps extends ListRowState {
  half: MonthTransaction
  fee: MonthTransaction | undefined
  look: CategoryLook | undefined
  names: MarkerNames
  wallets: Map<string, Pick<Wallet, 'name' | 'currency'>>
  /** All wallets are shown, so the row stands for both halves. */
  bothHalves: boolean
}

export function TransferRow({
  half,
  fee,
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
  // A search may find the half that came in with the fee, which is of the from wallet.
  const feeText = fee && `fee ${unsignedAmount(fee.amount, wallets.get(fee.walletId)!.currency)}`
  const details = rowDetails(half, { categoryName: undefined, walletName: undefined, ...names })
  return (
    <ListRow id={half.id} {...state}>
      <span className="min-w-0 font-semibold">
        <CategoryLabel
          look={look}
          size={32}
          title={bothHalves ? `${from} → ${to}` : oneSide}
          details={[feeText, details].filter(Boolean).join(' · ')}
        />
      </span>
      {isPlain ? (
        <span className="tabular-nums">{unsignedAmount(half.amount, own.currency)}</span>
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
