import { describe, expect, it } from 'vitest'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { testDb } from './test-db'

it('accepts an existing row and rejects a missing one', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['theme', 'dark'])
  await expect(assertExists(tx, 'settings', 'theme')).resolves.toBeUndefined()
  await expect(assertExists(tx, 'settings', 'gone')).rejects.toThrow(IntegrityError)
})

it('rejects a taken value but lets a row keep its own', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['a', 'Cash'])
  await expect(assertUnique(tx, 'settings', 'value', 'cash')).rejects.toThrow(IntegrityError)
  await expect(
    assertUnique(tx, 'settings', 'value', 'cash', { exceptId: 'a' }),
  ).resolves.toBeUndefined()
  await expect(assertUnique(tx, 'settings', 'value', 'Card')).resolves.toBeUndefined()
})

it('refuses names that are not plain identifiers', async () => {
  await expect(assertExists(testDb(), 'settings; DROP TABLE settings', 'a')).rejects.toThrow()
})

it('says in plain words that the row is gone', async () => {
  const tx = testDb()
  await expect(assertExists(tx, 'settings', 'gone')).rejects.toThrow('This no longer exists.')
})

it('names the taken value in the error', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['a', 'Cash'])
  await expect(assertUnique(tx, 'settings', 'value', 'Cash')).rejects.toThrow(
    'settings already has "Cash" in value',
  )
})

it('compares letters without regard to case in every alphabet', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['a', 'Éclair'])
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['b', 'Наличные'])
  await expect(assertUnique(tx, 'settings', 'value', 'ÉCLAIR')).rejects.toThrow(IntegrityError)
  await expect(assertUnique(tx, 'settings', 'value', 'éclair')).rejects.toThrow(IntegrityError)
  await expect(assertUnique(tx, 'settings', 'value', 'наличные')).rejects.toThrow(IntegrityError)
  await expect(assertUnique(tx, 'settings', 'value', 'НАЛИЧНЫЕ')).rejects.toThrow(IntegrityError)
  await expect(
    assertUnique(tx, 'settings', 'value', 'Наличные', { exceptId: 'b' }),
  ).resolves.toBeUndefined()
  await expect(assertUnique(tx, 'settings', 'value', 'Безналичные')).resolves.toBeUndefined()
})

it('treats the value as data, so SQL wildcards and quotes only match themselves', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['a', "it's 100%"])
  await expect(assertUnique(tx, 'settings', 'value', '%')).resolves.toBeUndefined()
  await expect(assertUnique(tx, 'settings', 'value', "it's 100%")).rejects.toThrow(IntegrityError)
})

it('lets an empty table take any value', async () => {
  const tx = testDb()
  await expect(assertUnique(tx, 'settings', 'value', 'anything')).resolves.toBeUndefined()
})

it('compares the id exactly, so a different case is a different row', async () => {
  const tx = testDb()
  await tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', ['Theme', 'dark'])
  await expect(assertExists(tx, 'settings', 'theme')).rejects.toThrow(IntegrityError)
})

it.each(['settings; DROP TABLE settings', 'Settings', 'a b', '', 'settings"', 'main.settings'])(
  'refuses %j as a table name before touching the database',
  async (name) => {
    const tx = testDb()
    const failure = assertExists(tx, name, 'x')
    await expect(failure).rejects.toThrow('Not a valid table or column name')
    await expect(failure).rejects.not.toBeInstanceOf(IntegrityError)
    await expect(tx.getOptional('SELECT id FROM settings')).resolves.toBeNull()
  },
)

it('refuses a column name that could carry SQL', async () => {
  const tx = testDb()
  await expect(assertUnique(tx, 'settings', 'value; --', 'x')).rejects.toThrow(
    'Not a valid table or column name',
  )
})

it('reports a table that does not exist as a database error, not as missing data', async () => {
  const tx = testDb()
  const failure = assertExists(tx, 'nowhere', 'x')
  await expect(failure).rejects.toThrow('no such table')
  await expect(failure).rejects.not.toBeInstanceOf(IntegrityError)
})

async function twoWallets() {
  const tx = testDb()
  const insert = (id: string, name: string, currency: string) =>
    tx.execute(
      `INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at)
       VALUES (?, ?, ?, 0, 0, 0, '', '')`,
      [id, name, currency],
    )
  await insert('a', 'Такси', 'TMT')
  await insert('b', 'Cash', 'USD')
  return tx
}

describe('unique within some rows', () => {
  it('allows a value used outside the limit and refuses it inside', async () => {
    const tx = await twoWallets()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'Cash', { scope: { currency: 'TMT' } }),
    ).resolves.toBeUndefined()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'Cash', { scope: { currency: 'USD' } }),
    ).rejects.toThrow(NameTakenError)
  })

  it('ignores case in every alphabet inside the limit', async () => {
    const tx = await twoWallets()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'такси', { scope: { currency: 'USD' } }),
    ).resolves.toBeUndefined()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'ТАКСИ', { scope: { currency: 'TMT' } }),
    ).rejects.toThrow(NameTakenError)
    await expect(
      assertUnique(tx, 'wallets', 'name', 'CASH', { scope: { currency: 'USD' } }),
    ).rejects.toThrow(NameTakenError)
  })

  it('lets a row keep its own value inside the limit', async () => {
    const tx = await twoWallets()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'Такси', {
        exceptId: 'a',
        scope: { currency: 'TMT' },
      }),
    ).resolves.toBeUndefined()
  })

  it('refuses a limit column that could carry SQL', async () => {
    const tx = await twoWallets()
    await expect(
      assertUnique(tx, 'wallets', 'name', 'x', { scope: { 'currency; --': 'TMT' } }),
    ).rejects.toThrow('Not a valid table or column name')
  })
})

async function topLevelAndChild() {
  const tx = testDb()
  const insert = (id: string, name: string, parent: string | null) =>
    tx.execute(
      `INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at)
       VALUES (?, ?, 'expense', ?, 'tag', NULL, 0, '', '')`,
      [id, name, parent],
    )
  await insert('food', 'Food', null)
  await insert('bread', 'Bread', 'food')
  return tx
}

describe('unique within rows that have no value', () => {
  it('finds a value among the rows whose column is null', async () => {
    const tx = await topLevelAndChild()
    await expect(
      assertUnique(tx, 'categories', 'name', 'food', { scope: { parent_id: null } }),
    ).rejects.toThrow(NameTakenError)
    await expect(
      assertUnique(tx, 'categories', 'name', 'bread', { scope: { parent_id: null } }),
    ).resolves.toBeUndefined()
  })

  it('does not mix them up with rows that have a value', async () => {
    const tx = await topLevelAndChild()
    await expect(
      assertUnique(tx, 'categories', 'name', 'food', { scope: { parent_id: 'food' } }),
    ).resolves.toBeUndefined()
    await expect(
      assertUnique(tx, 'categories', 'name', 'bread', { scope: { parent_id: 'food' } }),
    ).rejects.toThrow(NameTakenError)
  })
})
