import { marksLook } from '../logic/column-looks'
import type { GridRow } from '../logic/cell-value'
import { FinishMark } from './finish-mark'
import { RefundMark } from './refund-mark'

interface RowMarksProps {
  row: GridRow
  /** A cell of the row holds a value that could not be kept. */
  refused: boolean
}

export function RowMarks({ row, refused }: RowMarksProps) {
  return (
    <td className={marksLook}>
      {/* Three lines of marks fit in the height of a row. */}
      <span className="flex max-h-[39px] flex-wrap items-center gap-x-1.5 overflow-hidden whitespace-nowrap *:text-[11px] *:leading-[13px]">
        {refused && (
          <span className="rounded-sm bg-danger-soft px-1 text-xs text-danger">not kept</span>
        )}
        {/* The frame of a proposal says it for all its rows. */}
        {!row.saved && !row.proposed && (
          <span className="rounded-sm bg-tint px-1 text-xs text-muted">not saved</span>
        )}
        {row.saved && row.toFinish && <FinishMark />}
        {row.saved && row.refund && <RefundMark />}
      </span>
    </td>
  )
}
