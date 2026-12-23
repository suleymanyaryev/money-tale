import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

interface FlowCardProps {
  title: string
  /** What money in and money out are called here. */
  names: [string, string]
  inflow: number
  outflow: number
  net: number
  currency: CurrencyCode
}

const signed = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)}`

export function FlowCard({ title, names, inflow, outflow, net, currency }: FlowCardProps) {
  return (
    <section
      aria-label={title}
      className="rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-xs text-muted"
    >
      <dl className="flex flex-wrap gap-x-2 gap-y-1 *:grow *:basis-[30%]">
        <div>
          <dt>{names[0]}</dt>
          <dd className="text-sm font-bold text-good tabular-nums">{signed(inflow, currency)}</dd>
        </div>
        <div>
          <dt>{names[1]}</dt>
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
