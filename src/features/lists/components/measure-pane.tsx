import { TextField } from '@/shared/ui/text-field'
import type { LatestTransaction } from '../logic/entries'
import { LatestTransactions } from './latest-transactions'

interface MeasurePaneProps {
  name: string
  latest: LatestTransaction[] | undefined
}

export function MeasurePane({ name, latest }: MeasurePaneProps) {
  return (
    <div className="grid max-w-md gap-5">
      <h2 className="text-lg font-bold">{name}</h2>
      <TextField label="Name" readOnly value={name} />
      <p className="text-sm text-muted">
        Built in. It cannot be renamed, merged or deleted, so that prices per unit can be compared.
      </p>
      <LatestTransactions transactions={latest} deletable={false} />
    </div>
  )
}
