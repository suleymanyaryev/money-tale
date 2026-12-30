import type { CurrencyCode } from '@/shared/money/currencies'
import { cn } from '@/shared/lib/cn'
import { signedWhole } from '@/shared/money/amount-text'
import { changeColor } from '../logic/change-color'
import { changeOf, type Compared } from '../logic/compared'

interface FigureProps {
  title: string
  /** Undefined while it is not known, which keeps its place. */
  compared: Compared | undefined
  /** Before what the amount is set beside, such as "usual". */
  beside: string | undefined
  text: (minor: number) => string
  /** Whether more than before is green or red. */
  moreIs: 'good' | 'bad'
  currency: CurrencyCode
  className?: string
}

export function Figure({
  title,
  compared,
  beside,
  text,
  moreIs,
  currency,
  className,
}: FigureProps) {
  const change = compared && changeOf(compared)
  return (
    <div>
      <dt className="text-xs text-muted">{title}</dt>
      <dd
        className={cn(
          'min-h-[1lh] text-[26px] leading-tight font-bold tabular-nums max-sm:text-xl',
          className,
        )}
      >
        {compared && text(compared.amount)}
      </dd>
      {(!compared || change) && (
        <>
          <dd className="mt-1 min-h-[1lh] text-xs text-muted tabular-nums">
            {compared?.before !== undefined && `${beside} ${text(compared.before)}`}
          </dd>
          <dd
            className={cn(
              'min-h-[1lh] text-sm font-semibold tabular-nums',
              change && changeColor(change, moreIs),
            )}
          >
            {change && signedWhole(change.by, currency)}
          </dd>
        </>
      )}
    </div>
  )
}
