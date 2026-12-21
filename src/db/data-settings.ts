import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { IntegrityError } from './integrity'
import type { WriteTx } from './migrations'

const mainCurrencyKey = 'main_currency'

export async function readMainCurrency(tx: WriteTx) {
  const row = await tx.getOptional<{ value: CurrencyCode }>(
    'SELECT value FROM data_settings WHERE id = ?',
    [mainCurrencyKey],
  )
  return row?.value
}

export async function setMainCurrency(code: CurrencyCode) {
  await powerSync.writeTransaction(async (tx) => {
    const current = await readMainCurrency(tx)
    // Every rate is expressed in the main currency, so it can change only while there are none.
    if (current && current !== code) {
      const rate = await tx.getOptional('SELECT id FROM rates LIMIT 1')
      if (rate) {
        throw new IntegrityError('The main currency cannot change while rates are saved')
      }
    }
    if (current && current !== code) {
      const transaction = await tx.getOptional('SELECT id FROM transactions LIMIT 1')
      if (transaction) {
        throw new IntegrityError('The main currency cannot change once there are transactions')
      }
    }
    await (current
      ? tx.execute('UPDATE data_settings SET value = ? WHERE id = ?', [code, mainCurrencyKey])
      : tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', [mainCurrencyKey, code]))
  })
}

export const mainCurrencyQuery = db
  .selectFrom('data_settings')
  .select('value')
  .where('id', '=', mainCurrencyKey)

export const transactionsExistQuery = db.selectFrom('transactions').select('id').limit(1)
