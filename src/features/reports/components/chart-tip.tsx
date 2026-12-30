import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

interface ChartTipProps {
  title: string
  /** An amount that the point does not have is left out. */
  amounts: { name: string; amount: number | undefined }[]
  currency: CurrencyCode
}

/** What a chart says of the point under the mouse or the arrow keys. A screen reader says it too. */
export function ChartTip({ title, amounts, currency }: ChartTipProps) {
  return (
    <div
      role="status"
      className="rounded-ui border border-edge bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap shadow-md"
    >
      <p className="font-semibold">{title}</p>
      {amounts.map(
        ({ name, amount }) =>
          amount !== undefined && (
            <p key={name} className="flex justify-between gap-4">
              <span className="text-muted">{name}</span>{' '}
              <b className="tabular-nums">{formatAmount(amount, currency)}</b>
            </p>
          ),
      )}
    </div>
  )
}
