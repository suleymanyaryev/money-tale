import { describe, expect, it } from 'vitest'
import { withPaths } from './told-apart'

const category = (
  id: string,
  name: string,
  kind: 'expense' | 'income' | null = 'expense',
  parentId: string | null = null,
  archived = 0,
) => ({ id, name, kind, parent_id: parentId, archived })

const pathsOf = (categories: ReturnType<typeof category>[]) =>
  Object.fromEntries(withPaths(categories).map(({ id, path }) => [id, path]))

describe('the path of a category', () => {
  it('is missing while no other category has its name', () => {
    expect(pathsOf([category('food', 'Food'), category('taxi', 'Taxi')])).toEqual({})
  })

  it('is the parent, or the kind of one that has none, whatever the case of the name', () => {
    const paths = pathsOf([
      category('food', 'Food & drink'),
      category('out', 'Other'),
      category('in', 'other', 'income'),
      category('of-food', 'Other', 'expense', 'food'),
    ])
    expect(paths).toEqual({
      out: 'expense/Other',
      in: 'income/other',
      'of-food': 'Food & drink/Other',
    })
  })

  it('is missing when the other one is archived, and for the archived one', () => {
    expect(pathsOf([category('out', 'Other'), category('in', 'Other', 'income', null, 1)])).toEqual(
      {},
    )
  })

  it('is missing for a built-in category and for one of the user that has its name', () => {
    expect(pathsOf([category('debt', 'Debt', null), category('own', 'Debt')])).toEqual({})
  })

  it('starts with the kind when the parent alone reads as another path', () => {
    const paths = pathsOf([
      category('income', 'Income', 'income'),
      category('top', 'Other', 'income'),
      category('child', 'Other', 'income', 'income'),
      category('misc-out', 'Misc'),
      category('misc-in', 'Misc', 'income'),
      category('a', 'Fees', 'expense', 'misc-out'),
      category('b', 'Fees', 'income', 'misc-in'),
    ])
    expect(paths).toMatchObject({
      top: 'income/Other',
      child: 'income/Income/Other',
      a: 'expense/Misc/Fees',
      b: 'income/Misc/Fees',
    })
  })
})
