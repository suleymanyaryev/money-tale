import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { TotalCheck } from '../logic/total-check'

const tones = {
  'no printed total': 'text-muted',
  matches: 'text-good',
  missing: 'text-danger',
  'too much': 'text-danger',
}

interface TotalCheckPanelProps {
  check: TotalCheck
  currency: CurrencyCode
  /** The fields between the sum and the verdict. */
  children: ReactNode
}

export function TotalCheckPanel({ check, currency, children }: TotalCheckPanelProps) {
  const { count, paid, leftOut, verdict } = check
  const text =
    'amount' in verdict ? `${formatAmount(verdict.amount, currency)} ${verdict.kind}` : verdict.kind
  return (
    <div
      role="group"
      aria-label="Total check"
      className="mt-2 grid gap-2 border-t-2 border-dashed border-field pt-3"
    >
      <p className="flex items-baseline justify-between gap-2 text-[13px] text-muted">
        {count} {count === 1 ? 'line' : 'lines'}, paid
        <b className="text-ink tabular-nums">{formatAmount(paid, currency)}</b>
      </p>
      {leftOut.length > 0 && (
        <p className="text-xs text-muted">
          {leftOut.map((other) => `${other.count} in ${other.currency}`).join(', ')}, not counted
        </p>
      )}
      {children}
      <p
        className={cn(
          'rounded-ui border border-current py-2 text-center text-xl font-bold tabular-nums',
          tones[verdict.kind],
        )}
      >
        {text}
      </p>
    </div>
  )
}
