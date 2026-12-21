import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WriteTx } from './migrations'
import { changeSetting, metaQuery, saveSetting, settingQuery } from './settings'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

/** Runs a compiled query on the test database. */
async function run(
  tx: WriteTx,
  query: { compile(): { sql: string; parameters: readonly unknown[] } },
) {
  const { sql, parameters } = query.compile()
  return tx.getOptional<{ value: string }>(sql, [...parameters])
}

beforeEach(() => {
  tx = testDb()
})

describe('saveSetting', () => {
  it('stores a new setting', async () => {
    await saveSetting('theme', 'dark')
    expect(await run(tx, settingQuery('theme'))).toEqual({ value: 'dark' })
  })

  it('replaces the value of a setting that already exists, without a second row', async () => {
    await saveSetting('theme', 'dark')
    await saveSetting('theme', 'light')
    expect(await run(tx, settingQuery('theme'))).toEqual({ value: 'light' })
    expect(
      await tx.getOptional('SELECT COUNT(*) AS total FROM settings WHERE id = ?', ['theme']),
    ).toEqual({ total: 1 })
  })

  it('keeps settings apart by key', async () => {
    await saveSetting('theme', 'dark')
    await saveSetting('other', 'x')
    expect(await run(tx, settingQuery('theme'))).toEqual({ value: 'dark' })
    expect(await run(tx, settingQuery('other'))).toEqual({ value: 'x' })
  })

  it('does not touch the facts about the database', async () => {
    await tx.execute('INSERT INTO app_meta (id, value) VALUES (?, ?)', ['theme', 'meta'])
    await saveSetting('theme', 'dark')
    expect(await run(tx, metaQuery('theme'))).toEqual({ value: 'meta' })
  })
})

const add = (old: string | undefined) => (old === undefined ? 'a' : `${old}a`)

describe('changeSetting', () => {
  it('computes the new value from the stored one, or from nothing', async () => {
    await changeSetting('count', add)
    await changeSetting('count', add)
    expect(await run(tx, settingQuery('count'))).toEqual({ value: 'aa' })
  })
})

describe('queries', () => {
  it('find nothing for a key that was never saved', async () => {
    expect(await run(tx, settingQuery('theme'))).toBeNull()
    expect(await run(tx, metaQuery('created_at'))).toBeNull()
  })

  it('treat the key as data', async () => {
    await saveSetting('a', '1')
    expect(await run(tx, settingQuery("a' OR '1'='1"))).toBeNull()
  })

  it('read from app_meta', async () => {
    await tx.execute('INSERT INTO app_meta (id, value) VALUES (?, ?)', ['created_at', 'then'])
    expect(await run(tx, metaQuery('created_at'))).toEqual({ value: 'then' })
  })
})
