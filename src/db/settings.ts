import { db, powerSync } from './database'

/** The new value is worked out inside the write, so quick changes in a row each count. */
export async function changeSetting(key: string, change: (old: string | undefined) => string) {
  await powerSync.writeTransaction(async (tx) => {
    const row = await tx.getOptional<{ value: string }>('SELECT value FROM settings WHERE id = ?', [
      key,
    ])
    const value = change(row?.value)
    await (row
      ? tx.execute('UPDATE settings SET value = ? WHERE id = ?', [value, key])
      : tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [key, value]))
  })
}

export const saveSetting = (key: string, value: string) => changeSetting(key, () => value)

export const settingQuery = (key: string) =>
  db.selectFrom('settings').select('value').where('id', '=', key)

export const metaQuery = (key: string) =>
  db.selectFrom('app_meta').select('value').where('id', '=', key)
