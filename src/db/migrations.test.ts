import { describe, expect, it } from 'vitest'
import { DatabaseTooNewError, migrations, runMigrations, type Migration } from './migrations'
import { testDb } from './test-db'

const meta = async (tx: ReturnType<typeof testDb>, id: string) => {
  const row = await tx.getOptional<{ value: string }>('SELECT value FROM app_meta WHERE id = ?', [
    id,
  ])
  return row?.value
}

const measures = (tx: ReturnType<typeof testDb>) =>
  tx.getAll<{ id: string; name: string }>('SELECT id, name FROM units')
const sixMeasures = ['kg', 'g', 'l', 'ml', 'm', 'm2'].map((name) => ({ id: name, name }))

describe('the built-in measures', () => {
  it('are in a new database, with their names as ids', async () => {
    const tx = testDb()
    await runMigrations(tx)
    expect(await measures(tx)).toEqual(sixMeasures)
  })

  it('come to a database at the version before, and leave its transactions as they are', async () => {
    const tx = testDb()
    await runMigrations(
      tx,
      migrations.filter(({ version }) => version <= 2),
    )
    await tx.execute('INSERT INTO transactions (id, amount, note) VALUES (?, ?, ?)', [
      'old',
      -100,
      'before',
    ])
    const before = await tx.getAll('SELECT * FROM transactions')
    expect(await measures(tx)).toEqual([])

    await runMigrations(tx)
    expect(await measures(tx)).toEqual(sixMeasures)
    expect(await tx.getAll('SELECT * FROM transactions')).toEqual(before)
  })
})

const builtIn = (tx: ReturnType<typeof testDb>) =>
  tx.getAll(
    "SELECT id, name, kind, parent_id, icon, color, archived FROM categories WHERE id IN ('transfer', 'commission') ORDER BY id DESC",
  )
const twoCategories = [
  {
    id: 'transfer',
    name: 'Transfer',
    kind: null,
    parent_id: null,
    icon: 'repeat',
    color: 'slate',
    archived: 0,
  },
  {
    id: 'commission',
    name: 'Commission',
    kind: 'expense',
    parent_id: null,
    icon: 'percent',
    color: 'slate',
    archived: 0,
  },
]

describe('the built-in categories', () => {
  it('are in a new database, with fixed ids', async () => {
    const tx = testDb()
    await runMigrations(tx)
    expect(await builtIn(tx)).toEqual(twoCategories)
  })

  it('come to a database at the version before, and leave what it had as it was', async () => {
    const tx = testDb()
    await runMigrations(
      tx,
      migrations.filter(({ version }) => version <= 3),
    )
    await tx.execute(
      "INSERT INTO categories (id, name, kind, archived) VALUES ('mine', 'Commission', 'expense', 0)",
    )
    await tx.execute(
      "INSERT INTO transactions (id, amount, category_id, note) VALUES ('old', -100, 'mine', 'before')",
    )
    const transactions = await tx.getAll('SELECT * FROM transactions')
    const categories = await tx.getAll('SELECT * FROM categories')
    expect(await builtIn(tx)).toEqual([])

    await runMigrations(tx)
    expect(await builtIn(tx)).toEqual(twoCategories)
    expect(await tx.getAll('SELECT * FROM transactions')).toEqual(transactions)
    expect(
      await tx.getAll("SELECT * FROM categories WHERE id NOT IN ('transfer', 'commission')"),
    ).toEqual(categories)
  })
})

describe('runMigrations', () => {
  it('prepares a new database', async () => {
    const tx = testDb()
    await runMigrations(tx)
    expect(await meta(tx, 'schema_version')).toBe(String(migrations.at(-1)!.version))
    expect(Date.parse((await meta(tx, 'created_at'))!)).not.toBeNaN()
  })

  it('runs only the migrations that are new, in order', async () => {
    const ran: number[] = []
    const step = (version: number): Migration => ({
      version,
      up: () => {
        ran.push(version)
        return Promise.resolve()
      },
    })
    const tx = testDb()
    await runMigrations(tx, [step(1), step(2)])
    await runMigrations(tx, [step(1), step(2)])
    await runMigrations(tx, [step(1), step(2), step(3), step(4)])
    expect(ran).toEqual([1, 2, 3, 4])
    expect(await meta(tx, 'schema_version')).toBe('4')
  })

  it('refuses data saved by a newer app', async () => {
    const tx = testDb()
    await runMigrations(tx, [{ version: 9, up: async () => {} }])
    await expect(runMigrations(tx)).rejects.toThrow(DatabaseTooNewError)
    expect(await meta(tx, 'schema_version')).toBe('9')
  })

  it('does not mark the data as migrated when a migration fails midway, so the next start retries', async () => {
    const tx = testDb()
    const ran: number[] = []
    const step = (version: number, fail = false): Migration => ({
      version,
      up: () => {
        ran.push(version)
        return fail ? Promise.reject(new Error(`step ${version} broke`)) : Promise.resolve()
      },
    })
    await runMigrations(tx, [step(1)])
    await expect(runMigrations(tx, [step(1), step(2), step(3, true), step(4)])).rejects.toThrow(
      'step 3 broke',
    )
    expect(await meta(tx, 'schema_version')).toBe('1')
    expect(ran).toEqual([1, 2, 3])

    await runMigrations(tx, [step(1), step(2), step(3), step(4)])
    expect(ran).toEqual([1, 2, 3, 2, 3, 4])
    expect(await meta(tx, 'schema_version')).toBe('4')
  })

  it('keeps the creation date when it runs again', async () => {
    const tx = testDb()
    await runMigrations(tx)
    await tx.execute('UPDATE app_meta SET value = ? WHERE id = ?', [
      '2020-01-01T00:00:00.000Z',
      'created_at',
    ])
    await runMigrations(tx, [...migrations, { version: 99, up: async () => {} }])
    expect(await meta(tx, 'created_at')).toBe('2020-01-01T00:00:00.000Z')
  })

  it('has nothing to do without migrations', async () => {
    const tx = testDb()
    await runMigrations(tx, [])
    expect(await meta(tx, 'schema_version')).toBeUndefined()
  })

  it('has released versions in rising order', () => {
    const versions = migrations.map((migration) => migration.version)
    expect(versions).toEqual([...new Set(versions)].toSorted((a, b) => a - b))
  })
})
