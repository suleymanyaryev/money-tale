import { beforeEach, describe, expect, it, vi } from 'vitest'
import { lastBackupQuery, readBackupData, readLastBackup, saveLastBackup } from './backup'
import { setMainCurrency } from './data-settings'
import { migrations, runMigrations, type WriteTx } from './migrations'
import { saveSetting, settingQuery } from './settings'
import { testDb } from './test-db'
import { saveWallet } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await runMigrations(tx)
})

async function read(query: { compile(): { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll(sql, [...parameters])
}

const cash = { name: 'Cash', currency: 'TMT' as const, openingBalance: 150_025 }

describe('readBackupData', () => {
  it('holds every row as stored, with money in minor units and empty values kept', async () => {
    await setMainCurrency('TMT')
    const id = await saveWallet(cash)

    const { tables } = await readBackupData()

    expect(tables.wallets).toEqual([
      {
        id,
        name: 'Cash',
        currency: 'TMT',
        opening_balance: 150_025,
        position: expect.any(Number) as number,
        archived: 0,
        created_at: expect.any(String) as string,
        updated_at: expect.any(String) as string,
      },
    ])
    expect(tables.data_settings).toEqual([{ id: 'main_currency', value: 'TMT' }])
    expect(tables.categories).toContainEqual(
      expect.objectContaining({ id: 'transfer', kind: null, parent_id: null }),
    )
    expect(tables.receipts).toEqual([])
  })

  it('holds no device setting and nothing about this database but its version', async () => {
    await saveSetting('theme', 'dark')

    const { databaseVersion, tables } = await readBackupData()

    expect(databaseVersion).toBe(migrations.at(-1)!.version)
    expect(Object.keys(tables)).not.toContain('settings')
    expect(Object.keys(tables)).not.toContain('app_meta')
    expect(JSON.stringify(tables)).not.toContain('dark')
  })

  it('is one moment of the data, without a write that arrives while the tables are read', async () => {
    const reading = readBackupData()
    const writing = saveWallet(cash)
    const [{ tables }] = await Promise.all([reading, writing])

    expect(tables.wallets).toEqual([])
  })
})

describe('saveLastBackup', () => {
  it('keeps the time of the last backup, and that nothing changed since', async () => {
    await saveSetting('changed_since_backup', '1')

    await saveLastBackup('2026-12-13T08:00:00.000Z')
    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await read(lastBackupQuery)).toEqual([{ value: '2026-12-20T18:04:11.482Z' }])
    expect(await read(settingQuery('changed_since_backup'))).toEqual([{ value: '0' }])
  })
})

describe('readLastBackup', () => {
  it('gives the time of the last backup, or nothing before the first', async () => {
    expect(await readLastBackup()).toBeUndefined()

    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await readLastBackup()).toBe('2026-12-20T18:04:11.482Z')
  })
})
