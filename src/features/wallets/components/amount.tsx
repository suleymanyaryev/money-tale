import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { minusOnlyAmount } from '@/shared/money/amount-text'

export function Amount({ minor, currency }: { minor: number; currency: CurrencyCode }) {
  return (
    <span className={cn('tabular-nums', minor < 0 && 'text-danger')}>
      {minusOnlyAmount(minor, currency)}
    </span>
  )
}
