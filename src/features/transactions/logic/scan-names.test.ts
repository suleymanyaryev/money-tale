import { expect, it } from 'vitest'
import { scanNames } from './scan-names'

const category = (id: string, name: string, extra = {}) => ({
  id,
  name,
  kind: 'expense' as const,
  parentId: null,
  archived: 0,
  ...extra,
})

it('gives each name as it is typed in a cell', () => {
  expect(
    scanNames({
      items: [{ id: 'milk', name: 'Milk' }],
      products: [{ id: 'prostokvashino', name: 'Prostokvashino' }],
      shops: [{ id: 'ak-gaya', name: 'Ak gaya' }],
      categories: [
        category('food', 'Food'),
        category('fun', 'Fun'),
        category('food-gifts', 'Gifts', { parentId: 'food' }),
        category('fun-gifts', 'Gifts', { parentId: 'fun' }),
        category('gym', 'Gym', { archived: 1 }),
        category('transfer', 'Transfer', { kind: null }),
        category('debt', 'Debt', { kind: null }),
        category('correction', 'Correction', { kind: null }),
        category('commission', 'Commission'),
      ],
    }),
  ).toEqual({
    items: ['Milk'],
    products: ['Prostokvashino'],
    categories: ['Food', 'Fun', 'Food/Gifts', 'Fun/Gifts', 'Commission'],
    shops: ['Ak gaya'],
  })
})
