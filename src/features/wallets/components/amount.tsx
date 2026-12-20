import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

export function Amount({ minor, currency }: { minor: number; currency: CurrencyCode }) {
  return (
    <span className={cn('tabular-nums', minor < 0 && 'text-danger')}>
      {formatAmount(minor, currency)} {currency}
    </span>
  )
}
