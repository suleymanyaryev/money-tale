import { describe, expect, it } from 'vitest'
import { foldedAt } from './folded'

describe('the columns a grid has no room for', () => {
  it.each([
    [1046, []],
    [866, ['event', 'note']],
    [706, ['event', 'note', 'tags']],
    [490, ['event', 'note', 'tags']],
  ])('at %i px are %j, and never the people', (width, folded) => {
    expect(foldedAt(width, false)).toEqual(folded)
  })

  it.each([
    [1046, []],
    [866, ['event', 'note']],
    [706, ['event', 'note', 'tags']],
    [490, ['event', 'note', 'tags', 'people']],
  ])('at %i px on a receipt are %j', (width, folded) => {
    expect(foldedAt(width, true)).toEqual(folded)
  })
})
