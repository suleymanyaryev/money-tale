import { Download } from 'lucide-react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { exportMatches } from '../utils/export-matches'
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
        <Button
          // Leaving the search line takes its hint away, which would move this button mid-click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void exportMatches()}
        >
          <Download size={14} aria-hidden /> CSV <KeyPill command="export-matches" />
        </Button>
        <AddButton />
      </div>
      <FlowCard title="Total of the matches" names={['In', 'Out']} {...flows} />
    </div>
  )
}
