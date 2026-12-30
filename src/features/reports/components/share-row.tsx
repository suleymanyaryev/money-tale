import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatWhole } from '@/shared/money/money'
import type { Share } from '../logic/chosen'
import { DetailRow, type DetailRowProps } from './detail-row'

interface ShareRowProps extends Omit<DetailRowProps, 'className' | 'children'> {
  share: Share
  /** The largest amount of the list, which the bar is drawn against. */
  largest: number
  currency: CurrencyCode
}

export function ShareRow({
  share: { id, name, amount },
  largest,
  currency,
  ...row
}: ShareRowProps) {
  // A refund can bring an amount below zero.
  const part = largest > 0 ? Math.max(amount / largest, 0) * 100 : 0
  const isNone = id === null
  return (
    <DetailRow className="grid-cols-[minmax(0,1fr)_auto] gap-y-1 py-1" {...row}>
      <span className={cn('truncate', isNone && 'text-muted italic')}>{name}</span>{' '}
      <span className="tabular-nums">{formatWhole(amount, currency)}</span>
      <span aria-hidden className="col-span-2 h-1 rounded-xs bg-tint">
        <span
          className={cn('block h-full rounded-xs', isNone ? 'bg-muted/30' : 'bg-muted/60')}
          style={{ width: `${part}%` }}
        />
      </span>
    </DetailRow>
  )
}
