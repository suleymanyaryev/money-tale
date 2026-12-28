import { Download } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import { countText } from '@/shared/lib/count-text'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { exportMatches } from '../utils/export-matches'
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
          {countText(count)} {count === 1 ? 'match' : 'matches'}
        </p>
        <Button onClick={() => void exportMatches()}>
          <Download size={14} aria-hidden /> CSV{' '}
          {/* The scroll area cuts off what is above the button. */}
          <KeyPill command="export-matches" place="right" />
        </Button>
      </div>
      <FlowCard title="Total of the matches" names={['In', 'Out']} {...flows} />
    </div>
  )
}
