import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'
import { IntegrityError } from './integrity'

const mainCurrencyKey = 'main_currency'

export async function setMainCurrency(code: CurrencyCode) {
  await powerSync.writeTransaction(async (tx) => {
    const row = await tx.getOptional<{ value: string }>(
      'SELECT value FROM data_settings WHERE id = ?',
      [mainCurrencyKey],
    )
    // Every rate is expressed in the main currency, so it can change only while there are none.
    if (row && row.value !== code) {
      const rate = await tx.getOptional('SELECT id FROM rates LIMIT 1')
      if (rate) throw new IntegrityError('The main currency cannot change while rates are saved')
    }
    await (row
      ? tx.execute('UPDATE data_settings SET value = ? WHERE id = ?', [code, mainCurrencyKey])
      : tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', [mainCurrencyKey, code]))
  })
}

export const mainCurrencyQuery = db
  .selectFrom('data_settings')
  .select('value')
  .where('id', '=', mainCurrencyKey)
