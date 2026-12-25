import { describe, expect, it } from 'vitest'
import { createdTexts, newName } from './typed-name'

const lines = [
  { newNames: [newName('person', 'Al'), newName('item', 'Pota')] },
  {},
  { newNames: [newName('item', 'pota'), newName('item', 'tea')] },
  { newNames: [newName('person', 'Bo'), newName('tag', 'trip')] },
]

describe('saying what an entering created', () => {
  it('names each name of one line', () => {
    expect(createdTexts(lines.slice(0, 1), false)).toEqual(['new person Al', 'new item Pota'])
  })

  it('counts each name of several lines once, list by list', () => {
    expect(createdTexts(lines, true)).toEqual(['2 new items', '2 new people', '1 new tag'])
  })

  it('says nothing when nothing was created', () => {
    expect(createdTexts([{}], false)).toEqual([])
    expect(createdTexts([{}], true)).toEqual([])
  })
})
