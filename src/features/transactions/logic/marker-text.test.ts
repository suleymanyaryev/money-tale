import { describe, expect, it } from 'vitest'
import { peopleText } from './marker-text'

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
