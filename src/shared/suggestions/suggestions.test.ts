import { describe, expect, it } from 'vitest'
import { highlighted, moveHighlight, suggestionKey, type Suggestion } from './suggestions'

const list: Suggestion[] = [{ name: 'Pot' }, { name: 'Potato' }, { name: 'Sweet potato' }]
const withCreate: Suggestion[] = [
  { name: 'Potato' },
  { name: 'Sweet potato' },
  { name: 'potat', create: 'item' },
]
const onlyCreate: Suggestion[] = [{ name: 'mango', create: 'item' }]

describe('the chosen suggestion', () => {
  it('is the first one that is not "Create …" until an arrow moves it', () => {
    expect(highlighted(list)).toBe(0)
    expect(highlighted(withCreate)).toBe(0)
  })

  it('is none when "Create …" is all there is, until an arrow moves onto it', () => {
    expect(highlighted(onlyCreate)).toBeUndefined()
    expect(highlighted(onlyCreate, 0)).toBe(0)
  })

  it('follows the arrows, around the ends', () => {
    expect(moveHighlight(4, 0, 'ArrowDown')).toBe(1)
    expect(moveHighlight(4, 3, 'ArrowDown')).toBe(0)
    expect(moveHighlight(4, 0, 'ArrowUp')).toBe(3)
    expect(moveHighlight(1, undefined, 'ArrowDown')).toBe(0)
    expect(moveHighlight(3, undefined, 'ArrowUp')).toBe(2)
  })
})

describe('the keys of the suggestions', () => {
  it('moves the choice with the arrows', () => {
    expect(suggestionKey('ArrowDown', list, 0)).toEqual({ kind: 'move', to: 1 })
    expect(suggestionKey('ArrowUp', list, undefined)).toEqual({ kind: 'move', to: 2 })
  })

  it('takes the chosen one with Tab, or the last, "Create …" if nothing is chosen', () => {
    expect(suggestionKey('Tab', list, 1)).toEqual({ kind: 'take', suggestion: { name: 'Potato' } })
    expect(suggestionKey('Tab', withCreate, 0)).toEqual({
      kind: 'take',
      suggestion: { name: 'Potato' },
    })
    expect(suggestionKey('Tab', onlyCreate, undefined)).toEqual({
      kind: 'take',
      suggestion: { name: 'mango', create: 'item' },
    })
  })

  it('leaves every other key, and every key when nothing is suggested', () => {
    expect(suggestionKey('Enter', list, 0)).toBeUndefined()
    expect(suggestionKey('Tab', [], undefined)).toBeUndefined()
    expect(suggestionKey('ArrowDown', [], undefined)).toBeUndefined()
  })
})
