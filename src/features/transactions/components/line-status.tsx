import { cn } from '@/shared/lib/cn'
import type { QuickLineReading } from '../logic/quick-line'
import type { EnteredResult } from '../logic/several-lines'

interface LineStatusProps {
  /** The line that was read. */
  text: string
  reading: QuickLineReading
  /** What Enter did, until the text changes. */
  result?: EnteredResult
  /** Which lines will stay, or the hint. */
  otherwise: string
}

export function LineStatus({ text, reading, result, otherwise }: LineStatusProps) {
  const [unreadable, ...others] = reading.pieces.filter((piece) => piece.kind === 'unreadable')
  const [warning, ...moreWarnings] = reading.warnings
  const first = unreadable
    ? `${text.slice(unreadable.start, unreadable.end)}: ${unreadable.reason}`
    : warning
  const more = unreadable ? others.length : moreWarnings.length
  return (
    <p role="status" className="min-w-0 truncate text-xs text-muted">
      {first && (
        <>
          <span className={unreadable ? 'font-semibold text-danger' : 'text-caution'}>
            {first}
            {more > 0 && ` +${more} more`}
          </span>
          {' · '}
        </>
      )}
      {result ? (
        <span className={cn(result.refused && !first && 'font-semibold text-danger')}>
          {result.text}
          {!unreadable && result.why}
        </span>
      ) : (
        otherwise
      )}
    </p>
  )
}
