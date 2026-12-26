import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type Child = [name: string, icon: CategoryIconName]

type Group = [
  name: string,
  kind: Database['categories']['kind'],
  color: CategoryColor,
  icon: CategoryIconName,
  children: Child[],
]

/** Part of migration 2. Once released, never edit it: change categories with a new migration. */
const groups: Group[] = [
  [
    'Food',
    'expense',
    'green',
    'utensils',
    [
      ['Fruits & veggies', 'apple'],
      ['Dairy & eggs', 'milk'],
      ['Meat, poultry & fish', 'beef'],
      ['Bread', 'croissant'],
      ['Water', 'droplets'],
      ['Other food', 'shopping-basket'],
      ['Snacks & drinks', 'cookie'],
      ['Takeaway', 'shopping-bag'],
      ['Restaurants & cafe', 'coffee'],
    ],
  ],
  [
    'Home',
    'expense',
    'amber',
    'house',
    [
      ['Cleaning & hygiene', 'spray-can'],
      ['Household goods', 'lamp'],
      ['Furniture', 'sofa'],
      ['Appliances', 'washing-machine'],
      ['Repairs', 'hammer'],
      ['Services', 'wrench'],
    ],
  ],
  [
    'Bills',
    'expense',
    'blue',
    'receipt-text',
    [
      ['Electricity', 'zap'],
      ['Water bill', 'droplet'],
      ['TV', 'tv'],
      ['Internet', 'wifi'],
      ['Phone', 'smartphone'],
      ['Subscriptions', 'repeat'],
    ],
  ],
  [
    'Transport',
    'expense',
    'indigo',
    'bus',
    [
      ['Taxi', 'car-taxi-front'],
      ['Tickets', 'ticket'],
    ],
  ],
  [
    'Personal',
    'expense',
    'purple',
    'user',
    [
      ['Clothing', 'shirt'],
      ['Barbershop', 'scissors'],
      ['Personal care', 'sparkles'],
    ],
  ],
  [
    'Health',
    'expense',
    'red',
    'heart-pulse',
    [
      ['Pharmacy', 'pill'],
      ['Doctor & tests', 'stethoscope'],
    ],
  ],
  [
    'Family',
    'expense',
    'pink',
    'users',
    [
      ['Baby', 'baby'],
      ['Family support', 'hand-heart'],
    ],
  ],
  [
    'Giving',
    'expense',
    'orange',
    'heart-handshake',
    [
      ['Gifts', 'gift'],
      ['Charity', 'hand-coins'],
    ],
  ],
  ['Documents', 'expense', 'slate', 'file-text', []],
  ['Other expense', 'expense', 'brown', 'circle-ellipsis', []],
  [
    'Earnings',
    'income',
    'teal',
    'wallet',
    [
      ['Salary', 'banknote'],
      ['Project', 'briefcase-business'],
      ['Service fees', 'handshake'],
      ['Selling', 'tag'],
      ['Gifts received', 'package-open'],
      ['From family', 'users'],
      ['Cashback & interest', 'percent'],
      ['Other income', 'coins'],
    ],
  ],
]

export async function insertStartingCategories(tx: WriteTx) {
  const now = new Date().toISOString()
  const insert =
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)'

  for (const [name, kind, color, icon, children] of groups) {
    const parentId = crypto.randomUUID()
    await tx.execute(insert, [parentId, name, kind, null, icon, color, now, now])
    for (const [childName, childIcon] of children) {
      await tx.execute(insert, [
        crypto.randomUUID(),
        childName,
        kind,
        parentId,
        childIcon,
        null,
        now,
        now,
      ])
    }
  }
}
