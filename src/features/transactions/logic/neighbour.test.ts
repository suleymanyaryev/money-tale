import { describe, expect, it } from 'vitest'
import { neighbour, neighbourOfGone } from './neighbour'

const ids = ['a', 'b', 'c']

describe('neighbour', () => {
  it('moves to the next and the previous', () => {
    expect(neighbour(ids, 'b', 1)).toBe('c')
    expect(neighbour(ids, 'b', -1)).toBe('a')
  })

  it('stays on the first and the last', () => {
    expect(neighbour(ids, 'c', 1)).toBe('c')
    expect(neighbour(ids, 'a', -1)).toBe('a')
  })

  it('starts at the first when nothing in the list is chosen', () => {
    expect(neighbour(ids, undefined, 1)).toBe('a')
    expect(neighbour(ids, 'gone', -1)).toBe('a')
  })

  it('has none in an empty list', () => {
    expect(neighbour([], undefined, 1)).toBeUndefined()
  })
})

describe('neighbourOfGone', () => {
  const before = ['a', 'b', 'c', 'd']

  it('goes to what came after it, and to what came before', () => {
    expect(neighbourOfGone(['a', 'c', 'd'], before, 'b', 1)).toBe('c')
    expect(neighbourOfGone(['a', 'c', 'd'], before, 'b', -1)).toBe('a')
  })

  it('passes over others that have gone too', () => {
    expect(neighbourOfGone(['a', 'd'], before, 'c', 1)).toBe('d')
    expect(neighbourOfGone(['a', 'd'], before, 'c', -1)).toBe('a')
  })

  it('goes to the nearest at the ends', () => {
    expect(neighbourOfGone(['b', 'c', 'd'], before, 'a', -1)).toBe('b')
    expect(neighbourOfGone(['a', 'b', 'c'], before, 'd', 1)).toBe('c')
  })

  it('goes to one that came up from below', () => {
    expect(neighbourOfGone(['a', 'b', 'c', 'e'], before, 'd', 1)).toBe('e')
  })

  it('has none in an empty list', () => {
    expect(neighbourOfGone([], before, 'b', 1)).toBeUndefined()
    expect(neighbourOfGone([], before, 'b', -1)).toBeUndefined()
  })
})
