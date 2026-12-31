import type { CellChange, CellField, MarkField } from './cell-value'
import type { Folded } from './folded'
import type { TransferField } from './transfer-details'

export type KeptField = CellField | MarkField | TransferField

/** `folded` is only while the cell itself has no column. */
type InMore = 'always' | 'folded'

interface SameValue {
  cell: KeptField
  shows?: keyof CellChange
  inMore?: InMore
  inTransferMore?: InMore
}

const sameValues: SameValue[] = [
  { cell: 'amount', shows: 'amount' },
  { cell: 'category', shows: 'categoryId' },
  { cell: 'qty', shows: 'quantity' },
  { cell: 'quantity', shows: 'quantity' },
  { cell: 'unit', shows: 'unitId' },
  { cell: 'size', shows: 'sizeQuantity' },
  { cell: 'wallet', shows: 'walletId', inMore: 'always' },
  { cell: 'people', shows: 'personIds', inMore: 'folded' },
  { cell: 'tags', shows: 'tagIds', inMore: 'folded', inTransferMore: 'folded' },
  { cell: 'event', shows: 'eventId', inMore: 'folded' },
  { cell: 'note', shows: 'note', inMore: 'folded', inTransferMore: 'folded' },
  { cell: 'date', inMore: 'always', inTransferMore: 'always' },
  { cell: 'shop', inMore: 'always' },
  { cell: 'before discount', inMore: 'always' },
  { cell: 'period', inMore: 'always' },
  { cell: 'original amount', inMore: 'always' },
  { cell: 'refund', inMore: 'always' },
  { cell: 'rate', inMore: 'always' },
  { cell: 'finish', inMore: 'always' },
  { cell: 'from', inTransferMore: 'always' },
  { cell: 'to', inTransferMore: 'always' },
  { cell: 'amount in', inTransferMore: 'always' },
  { cell: 'fee', inTransferMore: 'always' },
]

const holds = (more: InMore | undefined, cell: KeptField, folded: Folded) =>
  more === 'always' || (more === 'folded' && folded.some((field) => field === cell))

const cellsOf = (rows: SameValue[]) => rows.map(({ cell }) => cell)

/**
 * A refused More cell has the old value of what it holds, or lacks it, and would put that back once
 * corrected.
 */
export function replacedInRow(field: KeptField, change: CellChange, folded: Folded) {
  const shown = cellsOf(
    sameValues.filter(({ shows }) => shows !== undefined && change[shows] !== undefined),
  )
  const isInMore = sameValues.some(
    ({ cell, inMore }) => cell === field && holds(inMore, cell, folded),
  )
  return isInMore ? [...shown, 'more' as const] : shown
}

export function replacedInTransfer(field: KeptField, folded: Folded): KeptField[] {
  const held = cellsOf(
    sameValues.filter(({ cell, inTransferMore }) => holds(inTransferMore, cell, folded)),
  )
  if (field === 'more') {
    return held
  }
  return held.includes(field) ? ['more'] : []
}
