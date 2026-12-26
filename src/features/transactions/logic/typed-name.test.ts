import { describe, expect, it } from 'vitest'
import { createdTexts, newName, typedCategoryOrWallet } from './typed-name'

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

describe('a category whose name others share', () => {
  const categories = [
    { id: 'taxi', name: 'Taxi' },
    { id: 'other-expense', name: 'Other expense' },
    { id: 'out', name: 'Other', path: 'expense/Other' },
    { id: 'in', name: 'Other', path: 'income/Other' },
    { id: 'of-food', name: 'Other', path: 'Food & drink/Other' },
    { id: 'misc-out', name: 'Misc', path: 'expense/Misc' },
    { id: 'misc-in', name: 'Misc', path: 'income/Misc' },
  ]
  const typed = (name: string, written = name) =>
    typedCategoryOrWallet('category', categories, name, written)

  it('is the one whose path is typed, whatever the case', () => {
    expect(typed('income/Other')).toEqual({ id: 'in' })
    expect(typed('food & drink/other')).toEqual({ id: 'of-food' })
  })

  it('is not guessed from the name alone, and the reason gives the paths as they are typed', () => {
    expect(typed('other')).toEqual({
      reason:
        'Several categories are named “Other”: expense/Other, income/Other or Food & drink/Other.',
    })
    expect(typed('Other', '/Other')).toEqual({
      reason:
        'Several categories are named “Other”: /expense/Other, /income/Other or /Food_&_drink/Other.',
    })
  })

  it('is not guessed from a start that fits only that name', () => {
    expect(typed('mis')).toEqual({
      reason: 'Several categories are named “Misc”: expense/Misc or income/Misc.',
    })
    expect(typed('oth', '/oth')).toEqual({ reason: '/oth is Other expense or Other.' })
  })

  it('leaves a name that one category has as it was', () => {
    expect(typed('taxi')).toEqual({ id: 'taxi' })
    expect(typed('ta')).toEqual({ id: 'taxi' })
  })
})
