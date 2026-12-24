import { cn } from '@/shared/lib/cn'
import type { QuickLineReading } from '../logic/quick-line'
import { newNamesOf } from '../logic/read-pieces'
import { markNewRows, type ReadsAsField } from '../logic/reads-as-rows'
import { ReadsAsRow } from './reads-as-row'

interface ReadsAsBoxProps {
  text: string
  reading: QuickLineReading
  rows: ReadsAsField[]
}

export function ReadsAsBox({ text, reading, rows }: ReadsAsBoxProps) {
  const unreadable = reading.pieces.filter((piece) => piece.kind === 'unreadable')
  return (
    <section
      aria-label="Reads as"
      className={cn(
        'relative rounded-xl border bg-surface px-3 py-2 text-[13px]',
        unreadable.length > 0 ? 'border-danger-edge' : 'border-edge',
      )}
    >
      <h2 className="mb-1 flex items-center justify-between text-xs font-semibold text-muted">
        Reads as
        {(reading.draft ?? reading.transferDraft) && (
          <span className="font-normal text-good">ready, Enter saves</span>
        )}
      </h2>
      <dl>
        {markNewRows(rows, newNamesOf(reading.pieces)).map((row) => (
          <ReadsAsRow key={row.field} {...row} />
        ))}
      </dl>
      {/* Outside the flow where the panel sits beside the quick line, which a taller panel would push up. */}
      <div className="grid gap-1 max-sm:mt-1 sm:absolute sm:inset-x-0 sm:bottom-full sm:z-30 sm:mb-1 sm:*:shadow-lg">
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
    </section>
  )
}
