import { describe, expect, it } from 'vitest'
import { eventText, peopleText, shopText } from './marker-text'

const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
  { id: 'my-wife', name: 'My wife' },
]

describe('people written as in the quick line', () => {
  it('writes @ before each name, in the order given, with _ for a space', () => {
    expect(peopleText(['son', 'my-wife', 'wife'], people)).toBe('@Son @My_wife @Wife')
  })

  it('writes nothing for no people', () => {
    expect(peopleText([], people)).toBe('')
  })

  it('skips a person that is not in the list', () => {
    expect(peopleText(['gone', 'son'], people)).toBe('@Son')
  })
})

describe('an event written as in the quick line', () => {
  const events = [
    { id: 'ramadan', name: 'Ramadan 2026' },
    { id: 'renovation', name: 'Renovation' },
  ]

  it('writes ^ before the name, with _ for a space', () => {
    expect(eventText('ramadan', events)).toBe('^Ramadan_2026')
  })

  it('writes nothing for no event, or one that is not in the list', () => {
    expect(eventText(null, events)).toBe('')
    expect(eventText('gone', events)).toBe('')
  })
})

describe('a shop written as in the quick line', () => {
  const shops = [{ id: 'ak-gaya', name: 'Ak gaya' }]

  it('writes shop: before the name, with _ for a space', () => {
    expect(shopText('ak-gaya', shops)).toBe('shop:Ak_gaya')
  })

  it('writes nothing for no shop, or one that is not in the list', () => {
    expect(shopText(null, shops)).toBe('')
    expect(shopText('gone', shops)).toBe('')
  })
})
