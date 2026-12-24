import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setMainCurrency } from './data-settings'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { deleteRate, ratesQuery, restoreRate, saveRate } from './rates'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function read(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

beforeEach(async () => {
  tx = testDb()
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
    const row = await tx.getOptional<{ created_at: string; updated_at: string }>(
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

const rowOf = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM rates WHERE id = ?', [id])

describe('deleting and undoing', () => {
  it('removes the rate, so an earlier one is valid again', async () => {
    await saveRate({ currency: 'USD', rate: 19.2, startDate: '2026-06-01' })
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    await deleteRate(id)
    expect(await read(ratesQuery)).toEqual([expect.objectContaining({ rate: 19.2 })])
  })

  it('refuses a rate that is not there', async () => {
    await expect(deleteRate('gone')).rejects.toThrow(IntegrityError)
  })

  it('puts the same row back, with its id and times', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    await tx.execute(
      "UPDATE rates SET created_at = '2026-01-01T00:00:00.000Z', updated_at = '2026-02-02T00:00:00.000Z'",
    )
    const before = await rowOf(id)
    await restoreRate(await deleteRate(id))
    expect(await rowOf(id)).toEqual(before)
  })

  it('refuses to put it back when its currency and date have a rate again, and keeps that one', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    const deleted = await deleteRate(id)
    await saveRate({ currency: 'USD', rate: 20, startDate: '2026-11-01' })
    await expect(restoreRate(deleted)).rejects.toThrow(IntegrityError)
    expect(await read(ratesQuery)).toEqual([expect.objectContaining({ rate: 20 })])
  })

  it('puts it back next to a rate of the same currency on another date', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    const deleted = await deleteRate(id)
    await saveRate({ currency: 'USD', rate: 20, startDate: '2027-01-01' })
    await restoreRate(deleted)
    expect(await read(ratesQuery)).toHaveLength(2)
  })

  it('refuses to put it back when its currency has become the main currency', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    const deleted = await deleteRate(id)
    await setMainCurrency('USD')
    await expect(restoreRate(deleted)).rejects.toThrow(IntegrityError)
    expect(await read(ratesQuery)).toEqual([])
  })

  it('refuses to put it back when the main currency is not the one it was expressed in', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    const deleted = await deleteRate(id)
    await setMainCurrency('EUR')
    await expect(restoreRate(deleted)).rejects.toThrow('main currency has changed')
    expect(await read(ratesQuery)).toEqual([])
  })

  it('unlocks the main currency once the last rate is deleted, and locks it again on undo', async () => {
    const id = await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-11-01' })
    await expect(setMainCurrency('EUR')).rejects.toThrow(IntegrityError)
    const deleted = await deleteRate(id)
    await setMainCurrency('TMT')
    await restoreRate(deleted)
    await expect(setMainCurrency('EUR')).rejects.toThrow(IntegrityError)
  })
})
