import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { dayHeading } from '../logic/days'

interface DetailsPaneProps {
  row: ListedTransaction
  look: CategoryLook | undefined
  wallet: { name: string; currency: CurrencyCode }
}

export function DetailsPane({ row, look, wallet }: DetailsPaneProps) {
  return (
    <div className="grid gap-1">
      <h2 className="text-lg font-bold">{dayHeading(row.date)}</h2>
      <p>{wallet.name}</p>
      <p className="tabular-nums">
        {row.amount > 0 && '+'}
        {formatAmount(row.amount, wallet.currency)} {wallet.currency}
      </p>
      <p>{look?.name ?? 'No category'}</p>
      {row.note && <p>{row.note}</p>}
    </div>
  )
}
