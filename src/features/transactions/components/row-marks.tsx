import { marksLook } from '../logic/column-looks'
import type { GridRow } from '../logic/cell-value'
import { FinishMark } from './finish-mark'
import { RefundMark } from './refund-mark'

interface RowMarksProps {
  row: GridRow
  /** A cell of the row holds a value that could not be kept. */
  refused: boolean
}

/** The last cell of a row, empty for an ordinary saved one. */
export function RowMarks({ row, refused }: RowMarksProps) {
  return (
    <td className={marksLook}>
      {/* Two lines of marks fit in the height of a row. */}
      <span className="flex max-h-8 flex-wrap items-center gap-x-1.5 overflow-hidden leading-4 whitespace-nowrap">
        {refused && (
          <span className="rounded-sm bg-danger-soft px-1 text-xs text-danger">not kept</span>
        )}
        {!row.saved && (
          <span className="rounded-sm bg-tint px-1 text-xs text-muted">not saved</span>
        )}
        {row.saved && row.toFinish && <FinishMark />}
        {row.saved && row.refund && <RefundMark />}
      </span>
    </td>
  )
}
