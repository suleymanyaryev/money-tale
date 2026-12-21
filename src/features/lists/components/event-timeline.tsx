import { useToday } from '@/shared/date/use-today'
import { eventTimeline } from '../logic/entries'

interface EventTimelineProps {
  startDate: string | null
  endDate: string | null
}

/** The year of today as a bar, with the range of the event and today marked. */
export function EventTimeline({ startDate, endDate }: EventTimelineProps) {
  const today = useToday()
  const timeline = eventTimeline({ startDate, endDate }, today)

  if (!timeline) {
    return <p className="text-sm text-muted">No dates. Add a start, an end, or both.</p>
  }

  return (
    <div>
      <div className="relative h-6 rounded bg-sunk">
        <div
          className="absolute top-1 h-4 min-w-1 rounded bg-accent"
          style={{ left: `${timeline.from}%`, width: `${timeline.to - timeline.from}%` }}
        />
        <div
          className="absolute top-0 h-6 w-px bg-ink"
          style={{ left: `${timeline.today}%` }}
          title="Today"
        />
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-[10px] text-muted">
        {['Jan', 'Apr', 'Jul', 'Oct', 'Dec'].map((month) => (
          <span key={month}>{month}</span>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted">{timeline.text}</p>
    </div>
  )
}
