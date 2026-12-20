import { expect, it } from 'vitest'
import { assertExists, assertUnique, IntegrityError } from './integrity'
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
  await expect(assertUnique(tx, 'settings', 'value', 'cash', 'a')).resolves.toBeUndefined()
  await expect(assertUnique(tx, 'settings', 'value', 'Card')).resolves.toBeUndefined()
})

it('refuses names that are not plain identifiers', async () => {
  await expect(assertExists(testDb(), 'settings; DROP TABLE settings', 'a')).rejects.toThrow()
})

it('names the missing row in the error', async () => {
  const tx = testDb()
  await expect(assertExists(tx, 'settings', 'gone')).rejects.toThrow(
    'No row in settings has the id gone',
  )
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
  await expect(assertUnique(tx, 'settings', 'value', 'Наличные', 'b')).resolves.toBeUndefined()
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
