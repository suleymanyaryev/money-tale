import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

interface MonthFlowCardProps {
  inflow: number
  outflow: number
  net: number
  currency: CurrencyCode
}

const signed = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)}`

export function MonthFlowCard({ inflow, outflow, net, currency }: MonthFlowCardProps) {
  return (
    <section
      aria-label="Month flows"
      className="rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-xs text-muted"
    >
      <dl className="grid grid-cols-3 gap-2">
        <div>
          <dt>Inflow</dt>
          <dd className="text-sm font-bold text-good tabular-nums">{signed(inflow, currency)}</dd>
        </div>
        <div>
          <dt>Outflow</dt>
          <dd className="text-sm font-bold text-danger tabular-nums">
            {signed(outflow, currency)}
          </dd>
        </div>
        <div>
          <dt>Net, {currency}</dt>
          <dd className="text-sm font-bold text-ink tabular-nums">{signed(net, currency)}</dd>
        </div>
      </dl>
    </section>
  )
}
