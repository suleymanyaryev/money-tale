import { expect, it, describe } from 'vitest'
import { shownColumns } from './cell-value'
import { editableColumns } from './editable-columns'
import { savedRow, transferRow } from './grid-rows'
import { transferOf } from './transfer-details'
import { outHalf } from './transfer-fixture'

const lent = savedRow({ ...outHalf, transferId: null, categoryId: 'debt' })

describe('the cells of a debt row', () => {
  it('are those a debt transaction has, and the keys pass over the others', () => {
    const walked = (isFolded: boolean) =>
      editableColumns(lent, shownColumns(isFolded)).map(({ field }) => field)
    expect(walked(false)).toEqual(['amount', 'wallet', 'people', 'tags', 'note', 'more'])
    expect(walked(true)).toEqual(['amount', 'wallet', 'people', 'tags', 'more'])
  })

  it('are all there on an ordinary row, and fewer on a transfer', () => {
    const columns = shownColumns(false)
    expect(editableColumns({ ...lent, categoryId: 'taxi' }, columns)).toEqual(columns)
    const transfer = transferRow(transferOf([outHalf, { ...outHalf, id: 'into', amount: 52_000 }]))
    expect(editableColumns(transfer, columns).map(({ field }) => field)).toEqual([
      'amount',
      'wallet',
      'tags',
      'note',
      'more',
    ])
  })
})
