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
