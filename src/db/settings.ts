import { db, powerSync } from './database'

export async function saveSetting(key: string, value: string) {
  await powerSync.writeTransaction(async (tx) => {
    const row = await tx.getOptional('SELECT id FROM settings WHERE id = ?', [key])
    await (row
      ? tx.execute('UPDATE settings SET value = ? WHERE id = ?', [value, key])
      : tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [key, value]))
  })
}

export const settingQuery = (key: string) =>
  db.selectFrom('settings').select('value').where('id', '=', key)

export const metaQuery = (key: string) =>
  db.selectFrom('app_meta').select('value').where('id', '=', key)
