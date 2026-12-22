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
const noOriginal = { originalAmount: null, originalCurrency: null }
const row = {
  personIds: ['wife', 'son'],
  tagIds: ['home-ag', 'gift'],
  eventId: 'renovation',
  note: 'airport',
  ...noOriginal,
}

describe('the smaller line of a day-card row', () => {
  it('puts the people, tags and event between the category and the note', () => {
    expect(
      rowDetails(row, { categoryName: 'Sweets', people, tags, events, walletName: 'Cash' }),
    ).toBe('Sweets · @Wife @Son · #home-ag #gift · ^Renovation · airport · Cash')
  })

  it('names the original amount after the note, unsigned', () => {
    expect(
      rowDetails(
        { ...row, originalAmount: -5000, originalCurrency: 'USD' },
        { categoryName: undefined, people, tags, events, walletName: 'Cash' },
      ),
    ).toBe('@Wife @Son · #home-ag #gift · ^Renovation · airport · orig 50.00 USD · Cash')
  })

  it('shows a row with only tags', () => {
    expect(
      rowDetails(
        { personIds: [], tagIds: ['gift'], eventId: null, note: '', ...noOriginal },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('#gift')
    expect(
      rowDetails(
        { personIds: [], tagIds: [], eventId: 'renovation', note: '', ...noOriginal },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('^Renovation')
  })

  it('leaves out what the row does not have', () => {
    expect(
      rowDetails(
        { personIds: [], tagIds: [], eventId: null, note: '', ...noOriginal },
        { categoryName: 'Sweets', people, tags, events, walletName: undefined },
      ),
    ).toBe('Sweets')
    expect(
      rowDetails(
        { personIds: ['son'], tagIds: [], eventId: null, note: '', ...noOriginal },
        { categoryName: undefined, people, tags, events, walletName: undefined },
      ),
    ).toBe('@Son')
  })
})
