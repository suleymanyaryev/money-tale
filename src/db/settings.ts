import { db, powerSync } from './database'
import type { WriteTx } from './migrations'

export async function readSetting(from: Pick<WriteTx, 'getOptional'>, key: string) {
  const row = await from.getOptional<{ value: string }>('SELECT value FROM settings WHERE id = ?', [
    key,
  ])
  return row?.value
}

export async function writeSetting(tx: WriteTx, key: string, value: string) {
  const row = await tx.getOptional('SELECT id FROM settings WHERE id = ?', [key])
  await (row
    ? tx.execute('UPDATE settings SET value = ? WHERE id = ?', [value, key])
    : tx.execute('INSERT INTO settings (id, value) VALUES (?, ?)', [key, value]))
}

/** The new value is worked out inside the write, so quick changes in a row each count. */
export async function changeSetting(key: string, change: (old: string | undefined) => string) {
  await powerSync.writeTransaction(async (tx) => {
    await writeSetting(tx, key, change(await readSetting(tx, key)))
  })
}

export const saveSetting = (key: string, value: string) => changeSetting(key, () => value)

export const settingQuery = (key: string) =>
  db.selectFrom('settings').select('value').where('id', '=', key)

export const metaQuery = (key: string) =>
  db.selectFrom('app_meta').select('value').where('id', '=', key)
