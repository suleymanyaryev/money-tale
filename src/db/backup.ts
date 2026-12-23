import { powerSync } from './database'
import { openKey } from './header-uses'
import { migrations, readVersion, runMigrations, setMeta } from './migrations'
import { appSchema } from './schema'
import { quickLineTextKey, rememberedWalletKey } from './setting-keys'
import { saveSetting, settingQuery, writeSetting } from './settings'

/** Device settings and the facts about this database stay here. A later table is backed up by default. */
const deviceTables = new Set(['settings', 'app_meta'])
const backupTables = appSchema.tables.filter(({ viewName }) => !deviceTables.has(viewName))

/** What a file is checked against: the type of every column that a backup holds. */
export const backupColumns: Record<string, Record<string, string>> = Object.fromEntries(
  backupTables.map(({ viewName, columns }) => [
    viewName,
    Object.fromEntries(columns.map(({ name, type }) => [name, type!])),
  ]),
)

export const latestVersion = migrations.at(-1)!.version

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
const changedKey = 'changed_since_backup'

export async function saveLastBackup(madeAt: string) {
  await saveSetting(lastBackupKey, madeAt)
  await saveSetting(changedKey, '0')
}

/** An app with its categories and units and nothing of the user's. */
export async function holdsNoData() {
  const row = await powerSync.getOptional(
    'SELECT 1 FROM wallets UNION ALL SELECT 1 FROM transactions LIMIT 1',
  )
  return row === null
}

/** Each may name rows that the restore removes. */
const forgotten = [rememberedWalletKey, quickLineTextKey, openKey]

/** A table that the backup lacks gets no rows, and a column that a row lacks stays empty. */
interface Restored {
  databaseVersion: number
  createdAt: string
  tables: Record<string, Record<string, unknown>[]>
}

/** Replaces the data with a checked backup, in one write, so a failure changes nothing. */
export function restoreBackup({ databaseVersion, createdAt, tables }: Restored, list = migrations) {
  return powerSync.writeTransaction(async (tx) => {
    for (const { viewName, columns } of backupTables) {
      await tx.execute(`DELETE FROM ${viewName}`)
      const names = ['id', ...columns.map(({ name }) => name)]
      // One trip to the worker of the database for the whole table.
      await tx.executeBatch(
        `INSERT INTO ${viewName} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
        (tables[viewName] ?? []).map((row) => names.map((name) => row[name] ?? null)),
      )
    }
    await setMeta(tx, 'schema_version', String(databaseVersion))
    await runMigrations(tx, list)

    await writeSetting(tx, lastBackupKey, createdAt)
    await writeSetting(tx, changedKey, '0')
    for (const key of forgotten) {
      await tx.execute('DELETE FROM settings WHERE id = ?', [key])
    }
  })
}

export const lastBackupQuery = settingQuery(lastBackupKey)

export async function readLastBackup() {
  const row = await powerSync.getOptional<{ value: string }>(
    'SELECT value FROM settings WHERE id = ?',
    [lastBackupKey],
  )
  return row?.value
}
