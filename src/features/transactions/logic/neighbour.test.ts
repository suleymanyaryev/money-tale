import { describe, expect, it } from 'vitest'
import { neighbour } from './neighbour'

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
