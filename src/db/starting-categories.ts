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
    'Food & drink',
    'expense',
    'green',
    'utensils',
    [
      ['Fruits & veggies', 'apple'],
      ['Dairy, breakfast & eggs', 'milk'],
      ['Meat, poultry & fish', 'beef'],
      ['Bread', 'croissant'],
      ['Water', 'droplets'],
      ['Other foods', 'shopping-basket'],
      ['Snacks, drinks & junk food', 'cookie'],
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
      ['Others', 'circle-ellipsis'],
    ],
  ],
  [
    'Fees & charges',
    'expense',
    'blue',
    'receipt-text',
    [
      ['Electricity bill', 'zap'],
      ['Water bill', 'droplet'],
      ['TV', 'tv'],
      ['Internet', 'wifi'],
      ['Phone', 'smartphone'],
      ['Subscriptions', 'repeat'],
      ['Documentation', 'file-text'],
    ],
  ],
  [
    'Transport',
    'expense',
    'indigo',
    'bus',
    [
      ['Bus', 'bus'],
      ['Taxi', 'car-taxi-front'],
      ['Airplane', 'plane'],
      ['Train', 'train'],
    ],
  ],
  [
    'Personal care & shopping',
    'expense',
    'purple',
    'user',
    [
      ['Clothing', 'shirt'],
      ['Barbershop', 'scissors'],
      ['Personal care', 'sparkles'],
      ['Electronics', 'laptop'],
      ['Accessories', 'glasses'],
      ['Others', 'circle-ellipsis'],
    ],
  ],
  [
    'Health & fitness',
    'expense',
    'red',
    'heart-pulse',
    [
      ['Pharmacy', 'pill'],
      ['Sports', 'dumbbell'],
      ['Doctor & tests', 'stethoscope'],
    ],
  ],
  [
    'Family & friends',
    'expense',
    'pink',
    'users',
    [
      ['Children & babies', 'baby'],
      ['Family support', 'hand-heart'],
      ['Friends', 'handshake'],
    ],
  ],
  [
    'Gifts & donations',
    'expense',
    'orange',
    'heart-handshake',
    [
      ['Gift', 'gift'],
      ['Charity', 'hand-coins'],
      ['Birthday', 'cake'],
      ['Marriage', 'heart'],
      ['Others', 'circle-ellipsis'],
    ],
  ],
  [
    'Earnings',
    'income',
    'teal',
    'wallet',
    [
      ['Salary', 'banknote'],
      ['Project', 'briefcase-business'],
      ['Interest', 'piggy-bank'],
      ['Cashback', 'percent'],
      ['Service fees', 'handshake'],
      ['Selling', 'tag'],
      ['Gifts received', 'package-open'],
      ['From family', 'users'],
      ['Others', 'circle-ellipsis'],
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
