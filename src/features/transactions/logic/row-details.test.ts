import { describe, expect, it } from 'vitest'
import { rowDetails } from './row-details'

const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
]
const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'gift', name: 'gift' },
]
const events = [{ id: 'renovation', name: 'Renovation' }]
const row = {
  personIds: ['wife', 'son'],
  tagIds: ['home-ag', 'gift'],
  eventId: 'renovation',
  periodStart: '2026-06',
  periodEnd: '2026-11',
  note: 'airport',
}

describe('the smaller line of a day-card row', () => {
  it('puts the people, tags, event and period between the category and the note', () => {
    expect(
      rowDetails(row, { categoryName: 'Sweets', people, tags, events, walletName: 'Cash' }),
    ).toBe('Sweets · @Wife @Son · #home-ag #gift · ^Renovation · Jun – Nov 2026 · airport · Cash')
  })

  it('shows a row with only tags', () => {
    expect(
      rowDetails(
        {
          personIds: [],
          tagIds: ['gift'],
          eventId: null,
          note: '',
          periodStart: null,
          periodEnd: null,
        },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('#gift')
    expect(
      rowDetails(
        {
          personIds: [],
          tagIds: [],
          eventId: 'renovation',
          note: '',
          periodStart: null,
          periodEnd: null,
        },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('^Renovation')
  })

  it('leaves out what the row does not have', () => {
    expect(
      rowDetails(
        { personIds: [], tagIds: [], eventId: null, note: '', periodStart: null, periodEnd: null },
        { categoryName: 'Sweets', people, tags, events, walletName: undefined },
      ),
    ).toBe('Sweets')
    expect(
      rowDetails(
        {
          personIds: ['son'],
          tagIds: [],
          eventId: null,
          note: '',
          periodStart: null,
          periodEnd: null,
        },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('@Son')
  })
})
