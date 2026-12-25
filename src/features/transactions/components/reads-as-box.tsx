import { cn } from '@/shared/lib/cn'
import type { QuickLineReading } from '../logic/quick-line'
import { newNamesOf } from '../logic/read-pieces'
import { markNewRows, type ReadsAsField } from '../logic/reads-as-rows'
import { ReadsAsCell } from './reads-as-cell'

interface ReadsAsBoxProps {
  reading: QuickLineReading
  rows: ReadsAsField[]
}

export function ReadsAsBox({ reading, rows }: ReadsAsBoxProps) {
  const unreadable = reading.pieces.some((piece) => piece.kind === 'unreadable')
  return (
    <section
      aria-label="Reads as"
      className={cn(
        // At least as tall as five lines of the quick line.
        'relative min-h-35 min-w-0 rounded-xl border border-dashed px-3 py-2 text-[13px]',
        unreadable ? 'border-danger-edge' : 'border-edge',
      )}
    >
      <p className="absolute top-0 right-3 flex gap-2 text-[11px]">
        {unreadable ? (
          <span className="text-danger">cannot be read</span>
        ) : (
          (reading.draft ?? reading.transferDraft) && (
            <span className="text-good">ready, Enter saves</span>
          )
        )}
        <span>typed</span>
        <span className="text-anchor">filled in</span>
        <span className="font-semibold text-caution">new</span>
      </p>
      {/* The columns give way only where the box cannot have its width. */}
      <dl className="grid grid-cols-2 gap-x-3 pt-2 leading-6 sm:grid-cols-[repeat(3,minmax(0,11rem))]">
        {markNewRows(rows, newNamesOf(reading.pieces)).map((row) => (
          <ReadsAsCell key={row.field} {...row} />
        ))}
      </dl>
    </section>
  )
}
