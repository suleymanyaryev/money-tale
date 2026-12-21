import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { readMainCurrency } from './data-settings'
import { assertExists } from './integrity'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { Database } from './schema'

export const ratesQuery = db
  .selectFrom('rates')
  .select(['id', 'currency', 'rate', 'start_date as startDate'])
  .orderBy('currency')
  .orderBy('start_date')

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

export async function saveRate({ currency, rate, startDate }: RateDraft) {
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new IntegrityError('A rate must be above zero.')
  }

  return powerSync.writeTransaction(async (tx) => {
    if ((await readMainCurrency(tx)) === currency) {
      throw new IntegrityError('The main currency has no rate of its own.')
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

export interface DeletedRate {
  row: Database['rates']
  /** The currency the rate was expressed in. */
  mainCurrency: CurrencyCode | undefined
}

export async function deleteRate(id: string): Promise<DeletedRate> {
  return powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'rates', id)
    const row = await tx.getOptional<Database['rates']>('SELECT * FROM rates WHERE id = ?', [id])
    await tx.execute('DELETE FROM rates WHERE id = ?', [id])
    return { row: row!, mainCurrency: await readMainCurrency(tx) }
  })
}

export async function restoreRate({ row, mainCurrency }: DeletedRate) {
  await powerSync.writeTransaction(async (tx) => {
    if ((await readMainCurrency(tx)) !== mainCurrency) {
      throw new IntegrityError('The main currency has changed, so this rate cannot come back.')
    }
    const same = await tx.getOptional(
      'SELECT id FROM rates WHERE currency = ? AND start_date = ?',
      [row.currency, row.start_date],
    )
    if (same) {
      throw new IntegrityError('There is a rate for the same currency and date again.')
    }

    await tx.execute(
      'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [row.id, row.currency, row.rate, row.start_date, row.created_at, row.updated_at],
    )
  })
}
