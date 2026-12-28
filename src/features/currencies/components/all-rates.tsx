import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { dayText } from '@/shared/date/calendar-date'

interface AllRatesProps {
  rates: { id: string; startDate: string; rate: number }[]
  onDelete: (id: string) => void
}

export function AllRates({ rates, onDelete }: AllRatesProps) {
  const sorted = rates.toSorted((a, b) => b.startDate.localeCompare(a.startDate))

  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted">
        <span className="relative">
          All rates ({sorted.length}) <KeyPill command="all-rates" />
        </span>
      </summary>
      <ul className="mt-1">
        {sorted.map(({ id, rate, startDate }) => (
          <li key={id} className="flex gap-3 border-b border-edge py-2 last:border-0">
            <span className="w-16 tabular-nums">{rate}</span>
            <span className="flex-1 text-muted">from {dayText(startDate)}</span>
            <Button
              aria-label={`Delete the rate from ${dayText(startDate)}`}
              onClick={() => onDelete(id)}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
    </details>
  )
}
