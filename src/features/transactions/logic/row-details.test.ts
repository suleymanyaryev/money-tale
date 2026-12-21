import { describe, expect, it } from 'vitest'
import { rowDetails } from './row-details'

const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
]
const events = [{ id: 'renovation', name: 'Renovation' }]
const row = { personIds: ['wife', 'son'], eventId: 'renovation', note: 'airport' }

describe('the smaller line of a day-card row', () => {
  it('puts the people and the event between the category and the note', () => {
    expect(rowDetails(row, { categoryName: 'Sweets', people, events, walletName: 'Cash' })).toBe(
      'Sweets · @Wife @Son · ^Renovation · airport · Cash',
    )
  })

  it('leaves out what the row does not have', () => {
    expect(
      rowDetails(
        { personIds: [], eventId: null, note: '' },
        { categoryName: 'Sweets', people, events, walletName: undefined },
      ),
    ).toBe('Sweets')
    expect(
      rowDetails(
        { personIds: ['son'], eventId: null, note: '' },
        { categoryName: undefined, people, events, walletName: undefined },
      ),
    ).toBe('@Son')
    expect(
      rowDetails(
        { personIds: [], eventId: 'renovation', note: '' },
        { categoryName: undefined, people, events, walletName: undefined },
      ),
    ).toBe('^Renovation')
  })
})
