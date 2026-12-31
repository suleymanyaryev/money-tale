import { expect, it, describe } from 'vitest'
import { shownColumns } from './cell-value'
import { editableColumns } from './editable-columns'
import type { Folded } from './folded'
import { savedRow, transferRow } from './grid-rows'
import { transferOf } from './transfer-details'
import { outHalf } from './transfer-fixture'

const lent = savedRow({ ...outHalf, transferId: null, categoryId: 'debt' })

const walked = (folded: Folded) =>
  editableColumns(lent, shownColumns(folded)).map(({ field }) => field)

describe('the cells of a debt row', () => {
  it('are those a debt transaction has, and the keys pass over the others', () => {
    expect(walked([])).toEqual(['amount', 'people', 'tags', 'note', 'more'])
    expect(walked(['event', 'note'])).toEqual(['amount', 'people', 'tags', 'more'])
  })

  it('are all there on an ordinary row, and fewer on a transfer', () => {
    const columns = shownColumns([])
    expect(editableColumns({ ...lent, categoryId: 'taxi' }, columns)).toEqual(columns)
    expect(columns.map(({ field }) => field).slice(0, 5)).toEqual([
      'item',
      'qty',
      'unit',
      'size',
      'amount',
    ])
    const transfer = transferRow(transferOf([outHalf, { ...outHalf, id: 'into', amount: 52_000 }]))
    expect(editableColumns(transfer, columns).map(({ field }) => field)).toEqual([
      'amount',
      'tags',
      'note',
      'more',
    ])
  })
})
