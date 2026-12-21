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
const row = { personIds: ['wife', 'son'], tagIds: ['home-ag', 'gift'], note: 'airport' }

describe('the smaller line of a day-card row', () => {
  it('puts the people between the category and the note', () => {
    expect(rowDetails(row, { categoryName: 'Sweets', people, tags, walletName: 'Cash' })).toBe(
      'Sweets · @Wife @Son · #home-ag #gift · airport · Cash',
    )
  })

  it('shows a row with only tags', () => {
    expect(
      rowDetails(
        { personIds: [], tagIds: ['gift'], note: '' },
        { categoryName: undefined, people, tags, walletName: undefined },
      ),
    ).toBe('#gift')
  })

  it('leaves out what the row does not have', () => {
    expect(
      rowDetails(
        { personIds: [], tagIds: [], note: '' },
        { categoryName: 'Sweets', people, tags, walletName: undefined },
      ),
    ).toBe('Sweets')
    expect(
      rowDetails(
        { personIds: ['son'], tagIds: [], note: '' },
        { categoryName: undefined, people, tags, walletName: undefined },
      ),
    ).toBe('@Son')
  })
})
