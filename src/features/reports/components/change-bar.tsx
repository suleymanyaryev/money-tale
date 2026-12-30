import { cn } from '@/shared/lib/cn'
import { changeColor } from '../logic/change-color'
import { changeOf, type Compared } from '../logic/compared'

interface ChangeBarProps {
  compared: Compared
  /** The largest amount of the list, which a bar with nothing before is drawn against. */
  largest: number
  moreIs: 'good' | 'bad'
}

/**
 * The amount against its own amount before: a mark at that, what is over it solid and what is missing
 * to it a dashed outline, so that the two differ without their colour.
 */
export function ChangeBar({ compared, largest, moreIs }: ChangeBarProps) {
  const { amount, before } = compared
  const change = changeOf(compared)
  const full = before === undefined ? largest : Math.max(amount, before)
  // A refund can bring an amount, now or before, below zero, and a child above its parent.
  const part = (value: number) =>
    full > 0 ? `${Math.min(Math.max(value / full, 0), 1) * 100}%` : '0%'
  const rest = before === undefined ? 0 : Math.abs(Math.max(amount, 0) - Math.max(before, 0))
  return (
    <span aria-hidden className="relative block h-2 rounded-xs bg-tint">
      <span
        className="absolute inset-y-0 left-0 rounded-l-xs bg-muted/45"
        style={{ width: part(Math.min(amount, before ?? amount)) }}
      />
      {before !== undefined && change && (
        <>
          <span
            className={cn(
              'absolute inset-y-0 rounded-r-xs',
              change.by > 0 ? 'bg-current' : 'border border-l-0 border-dashed border-current',
              changeColor(change, moreIs) ?? 'text-muted',
            )}
            style={{ left: part(Math.min(amount, before)), width: part(rest) }}
          />
          <span
            className="absolute -inset-y-1 -ml-px w-0.5 rounded-full bg-ink"
            style={{ left: part(before) }}
          />
        </>
      )}
    </span>
  )
}
