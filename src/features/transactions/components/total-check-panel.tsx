import type { ReactNode } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { leftOutText, linesText } from '../logic/receipt-text'
import type { TotalCheck } from '../logic/total-check'
import { Verdict } from './verdict'

interface TotalCheckPanelProps {
  check: TotalCheck
  currency: CurrencyCode
  /** The fields between the sum and the verdict. */
  children: ReactNode
}

export function TotalCheckPanel({ check, currency, children }: TotalCheckPanelProps) {
  const { count, paid, leftOut, verdict } = check
  return (
    <div
      role="group"
      aria-label="Total check"
      className="mt-2 grid gap-2 border-t-2 border-dashed border-field pt-3"
    >
      <p className="flex items-baseline justify-between gap-2 text-[13px] text-muted">
        {linesText(count)}, paid
        <b className="text-ink tabular-nums">{formatAmount(paid, currency)}</b>
      </p>
      {leftOut.length > 0 && <p className="text-xs text-muted">{leftOutText(leftOut)}</p>}
      {children}
      <Verdict
        verdict={verdict}
        currency={currency}
        className="rounded-ui border border-current py-2 text-center text-xl font-bold tabular-nums"
      />
    </div>
  )
}
