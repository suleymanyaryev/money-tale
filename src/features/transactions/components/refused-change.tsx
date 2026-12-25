import type { Refusal } from '@/db/many-transactions'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { Button } from '@/shared/ui/button'
import { deselectRefusedKey } from '../logic/form-keys'
import { matchCount } from '../logic/matches-total'

interface RefusedChangeProps {
  /** The selected ones. */
  rows: { id: string; transferId: string | null }[]
  refusals: Refusal[]
  onDeselect: () => void
}

export function RefusedChange({ rows, refusals, onDeselect }: RefusedChangeProps) {
  const deselectRef = useButtonCommand<HTMLButtonElement>(deselectRefusedKey, true)
  const byReason = Map.groupBy(refusals, ({ reason }) => reason)
  const countOf = (some: Refusal[]) => {
    const ids = new Set(some.map(({ id }) => id))
    return matchCount(rows.filter(({ id }) => ids.has(id)))
  }
  const count = countOf(refusals).toLocaleString('en-US')

  return (
    <div
      role="alert"
      className="grid justify-items-start gap-2 rounded-ui border border-danger-edge bg-danger-soft px-3 py-2 text-[13px] text-danger"
    >
      <p className="font-bold">
        Nothing changed: {count} of {matchCount(rows).toLocaleString('en-US')} cannot take this.
      </p>
      <ul>
        {[...byReason].map(([reason, some]) => (
          <li key={reason}>
            {countOf(some).toLocaleString('en-US')} × {reason}
          </li>
        ))}
      </ul>
      <Button ref={deselectRef} className="text-ink" onClick={onDeselect}>
        Deselect those <KeyPill command={deselectRefusedKey.id} />
      </Button>
    </div>
  )
}
