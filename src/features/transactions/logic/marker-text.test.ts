import { describe, expect, it } from 'vitest'
import { eventText, peopleText, shopText, tagsText } from './marker-text'

const people = [
  { id: 'wife', name: 'Wife' },
  { id: 'son', name: 'Son' },
  { id: 'my-wife', name: 'My wife' },
]

const tags = [
  { id: 'home-ag', name: 'home-ag' },
  { id: 'gift', name: 'gift' },
  { id: 'my-tag', name: 'My tag' },
]

describe('people written as in the quick line', () => {
  it('writes @ before each name, in the order of the names, with _ for a space', () => {
    expect(peopleText(['wife', 'son', 'my-wife'], people)).toBe('@My_wife @Son @Wife')
  })

  it('puts the names in the Turkmen order', () => {
    const named = ['Zebra', 'Çary', 'çary kiçi', 'Cat'].map((name) => ({ id: name, name }))
    expect(peopleText(['Zebra', 'Çary', 'çary kiçi', 'Cat'], named)).toBe(
      '@Cat @Çary @çary_kiçi @Zebra',
    )
  })

  it('writes nothing for no people', () => {
    expect(peopleText([], people)).toBe('')
  })

  it('skips a person that is not in the list', () => {
    expect(peopleText(['gone', 'son'], people)).toBe('@Son')
  })
})

describe('tags written as in the quick line', () => {
  it('writes # before each name, in the order of the names, with _ for a space', () => {
    expect(tagsText(['my-tag', 'home-ag', 'gift'], tags)).toBe('#gift #home-ag #My_tag')
  })

  it('puts the names in the Turkmen order', () => {
    const named = ['zebra', 'çaý', 'cat'].map((name) => ({ id: name, name }))
    expect(tagsText(['zebra', 'çaý', 'cat'], named)).toBe('#cat #çaý #zebra')
  })

  it('writes nothing for no tags', () => {
    expect(tagsText([], tags)).toBe('')
  })

  it('skips a tag that is not in the list', () => {
    expect(tagsText(['gone', 'gift'], tags)).toBe('#gift')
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
