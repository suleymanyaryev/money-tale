import { expect, it } from 'vitest'
import { drawnMatches } from './drawn-matches'

const found = ['a1', 'a2', 'b1', 'b2', 'b3', 'c1'].map((id) => ({ id, date: id[0]! }))
const ids = (count: number) => drawnMatches(found, count).map(({ id }) => id)

it('draws the first matches, to the end of the last day, so its total is whole', () => {
  expect(ids(1)).toEqual(['a1', 'a2'])
  expect(ids(2)).toEqual(['a1', 'a2'])
  expect(ids(3)).toEqual(['a1', 'a2', 'b1', 'b2', 'b3'])
})

it('draws all when there are fewer', () => {
  expect(ids(6)).toHaveLength(6)
  expect(ids(60)).toHaveLength(6)
  expect(drawnMatches([], 60)).toEqual([])
})
