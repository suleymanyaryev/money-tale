import { DummyDriver, Kysely, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setMainCurrency } from './data-settings'
import { IntegrityError } from './integrity'
import type { MigrationTx } from './migrations'
import { ratesQuery, ratesValidOnQuery, saveRate } from './rates'
import type { Database } from './schema'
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

async function read(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return current.tx!.getAll<Record<string, unknown>>(sql, [...parameters])
}

const validOn = async (date: string) => {
  const rows = await read(ratesValidOnQuery(date))
  return rows
    .map(({ currency, rate }) => `${currency as string} ${rate as number}`)
    .toSorted((a, b) => a.localeCompare(b))
}

beforeEach(async () => {
  current.tx = testDb()
  await setMainCurrency('TMT')
})

describe('saving a rate', () => {
  it('keeps the currency, the rate, the start date and the times', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    expect(await read(ratesQuery)).toEqual([
      {
        id,
        currency: 'USD',
        rate: 19.5,
        startDate: '2026-11-01',
      },
    ])
    const row = await current.tx!.getOptional<{ created_at: string; updated_at: string }>(
      'SELECT created_at, updated_at FROM rates',
    )
    expect(Number.isNaN(Date.parse(row!.created_at))).toBe(false)
    expect(row?.updated_at).toBe(row?.created_at)
  })

  it('replaces the value for a date that already has a rate, leaving one row', async () => {
    const first = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    const second = await saveRate({ currency: 'USD', rate: 19.6, startDate: '2026-11-01' })
    expect(second).toBe(first)
    expect(await read(ratesQuery)).toEqual([
      { id: first, currency: 'USD', rate: 19.6, startDate: '2026-11-01' },
    ])
  })

  it('keeps one row per currency and date, so the same date for another currency is a new row', async () => {
    await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    await saveRate({ currency: 'EUR', rate: 21, startDate: '2026-11-01' })
    await saveRate({ currency: 'USD', rate: 19.8, startDate: '2027-01-01' })
    expect(await read(ratesQuery)).toHaveLength(3)
  })

  it.each([0, -1, -0.5, NaN, Infinity])('refuses the rate %s', async (rate) => {
    await expect(saveRate({ currency: 'USD', rate, startDate: '2026-11-01' })).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(ratesQuery)).toEqual([])
  })

  it('refuses a rate for the main currency', async () => {
    await expect(saveRate({ currency: 'TMT', rate: 1, startDate: '2026-11-01' })).rejects.toThrow(
      IntegrityError,
    )
    expect(await read(ratesQuery)).toEqual([])
  })

  it('refuses a rate for the new main currency after it was changed', async () => {
    await setMainCurrency('USD')
    await saveRate({ currency: 'TMT', rate: 0.05, startDate: '2026-11-01' })
    await expect(saveRate({ currency: 'USD', rate: 1, startDate: '2026-11-01' })).rejects.toThrow(
      IntegrityError,
    )
  })
})

describe('the rate valid on a date', () => {
  beforeEach(async () => {
    await saveRate({ currency: 'USD', rate: 19.2, startDate: '2026-06-01' })
    await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    await saveRate({ currency: 'EUR', rate: 21, startDate: '2027-03-01' })
  })

  it('is none before the first rate starts', async () => {
    expect(await validOn('2026-05-31')).toEqual([])
  })

  it('is the first rate on its start date', async () => {
    expect(await validOn('2026-06-01')).toEqual(['USD 19.2'])
  })

  it('is still the earlier rate the day before the next one starts', async () => {
    expect(await validOn('2026-10-31')).toEqual(['USD 19.2'])
  })

  it('is the next rate on its start date', async () => {
    expect(await validOn('2026-11-01')).toEqual(['USD 19.5'])
  })

  it('is the latest rate between two starts and after the last one', async () => {
    expect(await validOn('2026-12-20')).toEqual(['USD 19.5'])
    expect(await validOn('2030-01-01')).toEqual(['EUR 21', 'USD 19.5'])
  })

  it('is none for a currency that has only a later rate', async () => {
    expect(await validOn('2027-02-28')).toEqual(['USD 19.5'])
    expect(await validOn('2027-03-01')).toEqual(['EUR 21', 'USD 19.5'])
  })

  it('does not depend on the order the rates were saved in', async () => {
    await saveRate({ currency: 'GBP', rate: 25, startDate: '2026-09-01' })
    await saveRate({ currency: 'GBP', rate: 24, startDate: '2026-01-01' })
    expect(await validOn('2026-08-31')).toEqual(['GBP 24', 'USD 19.2'])
  })
})

describe('all rates', () => {
  it('are listed by currency, then by start date', async () => {
    await saveRate({ currency: 'USD', rate: 19.8, startDate: '2027-01-01' })
    await saveRate({ currency: 'EUR', rate: 21, startDate: '2026-11-01' })
    await saveRate({ currency: 'USD', rate: 19.2, startDate: '2026-06-01' })
    const rows = await read(ratesQuery)
    expect(rows.map((row) => `${row.currency as string} ${row.startDate as string}`)).toEqual([
      'EUR 2026-11-01',
      'USD 2026-06-01',
      'USD 2027-01-01',
    ])
  })
})
