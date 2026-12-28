import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { minusOnlyAmount } from '@/shared/money/amount-text'

interface TotalCardProps {
  title: string
  minor: number
  currency: CurrencyCode
  className?: string
}

export function TotalCard({ title, minor, currency, className }: TotalCardProps) {
  return (
    <div className="rounded-xl border border-edge bg-surface px-3.5 py-2">
      <dt className="text-xs text-muted">{title}</dt>
      <dd className={cn('text-lg font-bold tabular-nums', className)}>
        {minusOnlyAmount(minor, currency)}
      </dd>
    </div>
  )
}
