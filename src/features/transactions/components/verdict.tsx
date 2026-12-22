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

interface VerdictProps {
  verdict: TotalCheck['verdict']
  currency: CurrencyCode
  className: string
}

export function Verdict({ verdict, currency, className }: VerdictProps) {
  return (
    <span className={cn(className, tones[verdict.kind])}>
      {'amount' in verdict
        ? `${formatAmount(verdict.amount, currency)} ${verdict.kind}`
        : verdict.kind}
    </span>
  )
}
