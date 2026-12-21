import { describe, expect, it } from 'vitest'
import { peopleText, tagsText } from './marker-text'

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

describe('tags written as in the quick line', () => {
  it('writes # before each name, in the order given, with _ for a space', () => {
    expect(tagsText(['gift', 'my-tag', 'home-ag'], tags)).toBe('#gift #My_tag #home-ag')
  })

  it('writes nothing for no tags', () => {
    expect(tagsText([], tags)).toBe('')
  })

  it('skips a tag that is not in the list', () => {
    expect(tagsText(['gone', 'gift'], tags)).toBe('#gift')
  })
})
