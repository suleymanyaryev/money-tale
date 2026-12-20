import { DummyDriver, Kysely, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mainCurrencyQuery, setMainCurrency } from './data-settings'
import type { MigrationTx } from './migrations'
import type { Database } from './schema'
import { saveSetting } from './settings'
import { testDb } from './test-db'

/** The real database cannot start under test, so its writes go to the test database instead. */
const current = vi.hoisted(() => ({ tx: undefined as MigrationTx | undefined }))

vi.mock('./database', () => ({
  powerSync: { writeTransaction: <T>(work: (tx: MigrationTx) => Promise<T>) => work(current.tx!) },
  // Compiles queries as the app does, without running them.
  db: new Kysely<Database>({
    dialect: {
      createAdapter: () => new SqliteAdapter(),
      createDriver: () => new DummyDriver(),
      createIntrospector: (db) => new SqliteIntrospector(db),
      createQueryCompiler: () => new SqliteQueryCompiler(),
    },
  }),
}))

async function readMainCurrency() {
  const { sql, parameters } = mainCurrencyQuery.compile()
  return current.tx!.getOptional<{ value: string }>(sql, [...parameters])
}

beforeEach(() => {
  current.tx = testDb()
})

describe('main currency', () => {
  it('is not there on a database that has never chosen one', async () => {
    expect(await readMainCurrency()).toBeNull()
  })

  it('is read back after it was set', async () => {
    await setMainCurrency('TMT')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('can be changed, and still has one row', async () => {
    await setMainCurrency('TMT')
    await setMainCurrency('USD')
    expect(await readMainCurrency()).toEqual({ value: 'USD' })
    expect(await current.tx!.getOptional('SELECT COUNT(*) AS total FROM data_settings')).toEqual({
      total: 1,
    })
  })

  it('is kept apart from the device settings', async () => {
    await saveSetting('theme', 'dark')
    expect(await readMainCurrency()).toBeNull()

    await setMainCurrency('EUR')
    expect(await current.tx!.getOptional('SELECT id, value FROM settings')).toEqual({
      id: 'theme',
      value: 'dark',
    })
  })

  it('is not read from a device setting with the same key', async () => {
    await saveSetting('main_currency', 'USD')
    expect(await readMainCurrency()).toBeNull()
  })
})
