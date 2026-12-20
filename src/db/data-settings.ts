import type { CurrencyCode } from '@/shared/money/currencies'
import { db, powerSync } from './database'

const mainCurrencyKey = 'main_currency'

export async function setMainCurrency(code: CurrencyCode) {
  await powerSync.writeTransaction(async (tx) => {
    const row = await tx.getOptional('SELECT id FROM data_settings WHERE id = ?', [mainCurrencyKey])
    await (row
      ? tx.execute('UPDATE data_settings SET value = ? WHERE id = ?', [code, mainCurrencyKey])
      : tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', [mainCurrencyKey, code]))
  })
}

export const mainCurrencyQuery = db
  .selectFrom('data_settings')
  .select('value')
  .where('id', '=', mainCurrencyKey)
