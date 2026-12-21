import { describe, expect, it } from 'vitest'
import { rowDetails } from './row-details'

const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
]
const row = { personIds: ['wife', 'son'], note: 'airport' }

describe('the smaller line of a day-card row', () => {
  it('puts the people between the category and the note', () => {
    expect(rowDetails(row, { categoryName: 'Sweets', people, walletName: 'Cash' })).toBe(
      'Sweets · @Wife @Son · airport · Cash',
    )
  })

  it('leaves out what the row does not have', () => {
    expect(
      rowDetails(
        { personIds: [], note: '' },
        { categoryName: 'Sweets', people, walletName: undefined },
      ),
    ).toBe('Sweets')
    expect(
      rowDetails(
        { personIds: ['son'], note: '' },
        { categoryName: undefined, people, walletName: undefined },
      ),
    ).toBe('@Son')
  })
})
