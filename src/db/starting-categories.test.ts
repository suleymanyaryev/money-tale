import { describe, expect, it } from 'vitest'
import { categoryColors } from '@/shared/category/category-colors'
import { categoryIconNames } from '@/shared/category/category-icons'
import { migrations, runMigrations } from './migrations'
import { testDb } from './test-db'

interface Row {
  id: string
  name: string
  kind: string
  parent_id: string | null
  icon: string
  color: string | null
  archived: number
}

const byText = (a: string, b: string) => a.localeCompare(b)

/** Without the built-in ones, which are not the user's. */
const readAll = (tx: ReturnType<typeof testDb>) =>
  tx.getAll<Row>(
    "SELECT id, name, kind, parent_id, icon, color, archived FROM categories WHERE id NOT IN ('transfer', 'commission', 'debt', 'correction')",
  )

/** Every group of the spec with its children, as the user reads them. */
const expected: Record<string, string[]> = {
  Food: [
    'Fruits & veggies',
    'Dairy & eggs',
    'Meat, poultry & fish',
    'Bread',
    'Water',
    'Other food',
    'Snacks & drinks',
    'Takeaway',
    'Restaurants & cafe',
  ],
  Home: ['Cleaning & hygiene', 'Household goods', 'Furniture', 'Appliances', 'Repairs', 'Services'],
  Bills: ['Electricity', 'Water bill', 'TV', 'Internet', 'Phone', 'Subscriptions'],
  Transport: ['Taxi', 'Tickets'],
  Personal: ['Clothing', 'Barbershop', 'Personal care'],
  Health: ['Pharmacy', 'Doctor & tests'],
  Family: ['Baby', 'Family support'],
  Giving: ['Gifts', 'Charity'],
  Documents: [],
  'Other expense': [],
  Earnings: [
    'Salary',
    'Project',
    'Service fees',
    'Selling',
    'Gifts received',
    'From family',
    'Cashback & interest',
    'Other income',
  ],
}

describe('the starting categories', () => {
  it('are created for a new database', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const rows = await readAll(tx)

    const tops = rows.filter(({ parent_id }) => !parent_id)
    expect(tops.map(({ name }) => name).toSorted(byText)).toEqual(
      Object.keys(expected).toSorted(byText),
    )
    for (const top of tops) {
      const children = rows.filter(({ parent_id }) => parent_id === top.id)
      expect(children.map(({ name }) => name).toSorted(byText), top.name).toEqual(
        expected[top.name]!.toSorted(byText),
      )
    }
    expect(rows).toHaveLength(51)
  })

  it('are created for a database from milestone 2, which keeps what it had', async () => {
    const tx = testDb()
    await runMigrations(tx, [migrations[0]!])
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'TMT', 500, 0, 0, 'then', 'then')",
    )

    await runMigrations(tx)

    expect(await readAll(tx)).toHaveLength(51)
    expect(await tx.getAll('SELECT name FROM wallets')).toEqual([{ name: 'Cash' }])
  })

  it('make Earnings the only income group, with income children', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const rows = await readAll(tx)
    const income = rows.filter(({ kind }) => kind === 'income')
    expect(income.map(({ name }) => name)).toContain('Earnings')
    expect(income.map(({ name }) => name)).not.toContain('Income')
    expect(income).toHaveLength(9)
    expect(rows.filter(({ kind }) => kind === 'expense')).toHaveLength(42)
  })

  it('give every category an icon of the set, every group a colour of the set, and no child one', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const rows = await readAll(tx)
    for (const row of rows) {
      expect(categoryIconNames, row.name).toContain(row.icon)
      if (row.parent_id) {
        expect(row.color, row.name).toBeNull()
      } else {
        expect(categoryColors, row.name).toContain(row.color)
      }
    }
  })

  it('give each group a colour of its own, and each category an id of its own', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const rows = await readAll(tx)
    const colors = rows.map(({ color }) => color).filter(Boolean)
    expect(new Set(colors).size).toBe(11)
    expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length)
    expect(rows.every(({ archived }) => archived === 0)).toBe(true)
  })

  it('come once, also when the database starts again after a category was deleted', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const before = await readAll(tx)
    const taxi = before.find(({ name }) => name === 'Taxi')!
    await tx.execute('DELETE FROM categories WHERE id = ?', [taxi.id])

    await runMigrations(tx)

    const rows = await readAll(tx)
    expect(rows).toHaveLength(50)
    expect(rows.some(({ name }) => name === 'Taxi')).toBe(false)
  })

  it('record when they were created', async () => {
    const tx = testDb()
    await runMigrations(tx)
    const row = await tx.getOptional<{ created_at: string; updated_at: string }>(
      "SELECT created_at, updated_at FROM categories WHERE name = 'Food'",
    )
    expect(Date.parse(row!.created_at)).not.toBeNaN()
    expect(row!.updated_at).toBe(row!.created_at)
  })
})
