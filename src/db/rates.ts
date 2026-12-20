import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { assertExists, IntegrityError } from './integrity'

/** Every rate, by currency and then by the date it starts. */
export const ratesQuery = db
  .selectFrom('rates')
  .select(['id', 'currency', 'rate', 'start_date as startDate'])
  .orderBy('currency')
  .orderBy('start_date')

/** One row per currency that has a rate on `date`: the one with the latest start date not after it. */
export const ratesValidOnQuery = (date: string) =>
  db
    .selectFrom('rates as current')
    .select(['current.currency', 'current.rate', 'current.start_date as startDate'])
    .where('current.start_date', '=', (eb) =>
      eb
        .selectFrom('rates as other')
        .select((inner) => inner.fn.max('other.start_date').as('latest'))
        .whereRef('other.currency', '=', 'current.currency')
        .where('other.start_date', '<=', date),
    )

export interface RateDraft {
  currency: CurrencyCode
  /** Main currency per one unit of `currency`. */
  rate: number
  /** The calendar day the rate starts, as `2026-11-01`. */
  startDate: string
}

/** Adds the rate, or replaces the value of the one that has this currency and start date. Resolves to its id. */
export async function saveRate({ currency, rate, startDate }: RateDraft) {
  if (!Number.isFinite(rate) || rate <= 0) throw new IntegrityError('A rate must be above zero')

  return powerSync.writeTransaction(async (tx) => {
    const main = await tx.getOptional<{ value: string }>(
      "SELECT value FROM data_settings WHERE id = 'main_currency'",
    )
    if (main?.value === currency) {
      throw new IntegrityError('The main currency has no rate of its own')
    }

    const now = new Date().toISOString()
    const same = await tx.getOptional<{ id: string }>(
      'SELECT id FROM rates WHERE currency = ? AND start_date = ?',
      [currency, startDate],
    )
    if (same) {
      await tx.execute('UPDATE rates SET rate = ?, updated_at = ? WHERE id = ?', [
        rate,
        now,
        same.id,
      ])
      return same.id
    }

    const id = crypto.randomUUID()
    await tx.execute(
      'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, currency, rate, startDate, now, now],
    )
    return id
  })
}

export interface RateRow {
  id: string
  currency: CurrencyCode
  rate: number
  start_date: string
  created_at: string
  updated_at: string
}

/** Resolves to the row that was removed, for `restoreRate`. */
export async function deleteRate(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'rates', id)
    const row = await tx.getOptional<RateRow>('SELECT * FROM rates WHERE id = ?', [id])
    await tx.execute('DELETE FROM rates WHERE id = ?', [id])
    return row!
  })
}

/** Puts a deleted rate back as it was, unless the rules of saving a rate now refuse it. */
export async function restoreRate(row: RateRow) {
  await powerSync.writeTransaction(async (tx) => {
    const main = await tx.getOptional<{ value: string }>(
      "SELECT value FROM data_settings WHERE id = 'main_currency'",
    )
    if (main?.value === row.currency) {
      throw new IntegrityError(`${row.currency} has become the main currency, so it has no rate`)
    }
    const same = await tx.getOptional(
      'SELECT id FROM rates WHERE currency = ? AND start_date = ?',
      [row.currency, row.start_date],
    )
    if (same) throw new IntegrityError('There is a rate for the same currency and date again')

    await tx.execute(
      'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [row.id, row.currency, row.rate, row.start_date, row.created_at, row.updated_at],
    )
  })
}
