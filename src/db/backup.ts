import { powerSync } from './database'
import { readVersion } from './migrations'
import { appSchema } from './schema'
import { saveSetting, settingQuery } from './settings'

/** Device settings and the facts about this database stay here. A later table is backed up by default. */
const deviceTables = new Set(['settings', 'app_meta'])
const backupTables = appSchema.tables.filter(({ viewName }) => !deviceTables.has(viewName))

/** One read transaction, so the backup is one moment of the data. */
export function readBackupData() {
  return powerSync.readTransaction(async (tx) => {
    const tables: Record<string, Record<string, unknown>[]> = {}
    for (const { viewName } of backupTables) {
      tables[viewName] = await tx.getAll<Record<string, unknown>>(`SELECT * FROM ${viewName}`)
    }
    return { databaseVersion: await readVersion(tx), tables }
  })
}

const lastBackupKey = 'last_backup_at'

export async function saveLastBackup(madeAt: string) {
  await saveSetting(lastBackupKey, madeAt)
  await saveSetting('changed_since_backup', '0')
}

export const lastBackupQuery = settingQuery(lastBackupKey)

export async function readLastBackup() {
  const row = await powerSync.getOptional<{ value: string }>(
    'SELECT value FROM settings WHERE id = ?',
    [lastBackupKey],
  )
  return row?.value
}
