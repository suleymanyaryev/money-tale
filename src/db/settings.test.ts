import { DummyDriver, Kysely, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MigrationTx } from './migrations'
import type { Database } from './schema'
import { metaQuery, saveSetting, settingQuery } from './settings'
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

/** Runs a compiled query on the test database. */
async function run(
  tx: MigrationTx,
  query: { compile(): { sql: string; parameters: readonly unknown[] } },
) {
  const { sql, parameters } = query.compile()
  return tx.getOptional<{ value: string }>(sql, [...parameters])
}

beforeEach(() => {
  current.tx = testDb()
})

describe('saveSetting', () => {
  it('stores a new setting', async () => {
    await saveSetting('theme', 'dark')
    expect(await run(current.tx!, settingQuery('theme'))).toEqual({ value: 'dark' })
  })

  it('replaces the value of a setting that already exists, without a second row', async () => {
    await saveSetting('theme', 'dark')
    await saveSetting('theme', 'light')
    expect(await run(current.tx!, settingQuery('theme'))).toEqual({ value: 'light' })
    expect(
      await current.tx!.getOptional('SELECT COUNT(*) AS total FROM settings WHERE id = ?', [
        'theme',
      ]),
    ).toEqual({ total: 1 })
  })

  it('keeps settings apart by key', async () => {
    await saveSetting('theme', 'dark')
    await saveSetting('other', 'x')
    expect(await run(current.tx!, settingQuery('theme'))).toEqual({ value: 'dark' })
    expect(await run(current.tx!, settingQuery('other'))).toEqual({ value: 'x' })
  })

  it('does not touch the facts about the database', async () => {
    await current.tx!.execute('INSERT INTO app_meta (id, value) VALUES (?, ?)', ['theme', 'meta'])
    await saveSetting('theme', 'dark')
    expect(await run(current.tx!, metaQuery('theme'))).toEqual({ value: 'meta' })
  })
})

describe('queries', () => {
  it('find nothing for a key that was never saved', async () => {
    expect(await run(current.tx!, settingQuery('theme'))).toBeNull()
    expect(await run(current.tx!, metaQuery('created_at'))).toBeNull()
  })

  it('treat the key as data', async () => {
    await saveSetting('a', '1')
    expect(await run(current.tx!, settingQuery("a' OR '1'='1"))).toBeNull()
  })

  it('read from app_meta', async () => {
    await current.tx!.execute('INSERT INTO app_meta (id, value) VALUES (?, ?)', [
      'created_at',
      'then',
    ])
    expect(await run(current.tx!, metaQuery('created_at'))).toEqual({ value: 'then' })
  })
})
