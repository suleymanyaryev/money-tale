import type { CurrencyCode } from '@/shared/money/currencies'
import { AddButton } from './add-button'
import { FlowCard } from './flow-card'

interface MatchesTotalProps {
  count: number
  inflow: number
  outflow: number
  net: number
  currency: CurrencyCode
}

export function MatchesTotal({ count, ...flows }: MatchesTotalProps) {
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center gap-2">
        <p className="font-semibold tabular-nums">
          {count.toLocaleString('en-US')} {count === 1 ? 'match' : 'matches'}
        </p>
        <AddButton />
      </div>
      <FlowCard title="Total of the matches" names={['In', 'Out']} {...flows} />
    </div>
  )
}
