import type { QuickLineReading } from '../logic/quick-line'

interface LineNoticesProps {
  /** The line that was read. */
  text: string
  reading: QuickLineReading
}

export function LineNotices({ text, reading }: LineNoticesProps) {
  const unreadable = reading.pieces.filter((piece) => piece.kind === 'unreadable')
  if (reading.warnings.length + unreadable.length === 0) {
    return null
  }
  return (
    <div className="grid gap-1">
      {reading.warnings.map((warning) => (
        <p key={warning} className="rounded-ui bg-notice-soft px-2 py-1 text-xs text-caution">
          {warning}
        </p>
      ))}
      {unreadable.map((piece) => (
        <p key={piece.start} className="rounded-ui bg-danger-soft px-2 py-1 text-xs text-danger">
          <b>{text.slice(piece.start, piece.end)}</b> cannot be read: {piece.reason}
        </p>
      ))}
    </div>
  )
}
