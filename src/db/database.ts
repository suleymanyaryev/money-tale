import { wrapPowerSyncWithKysely } from '@powersync/kysely-driver'
import { PowerSyncDatabase, WASQLiteVFS } from '@powersync/web'
import { runMigrations } from './migrations'
import { appSchema, type Database } from './schema'

/**
 * Local SQLite database. `connect()` is never called, so nothing leaves the device.
 *
 * Do not change `dbFilename` or `vfs`: PowerSync does not move data between files or storage modes.
 * OPFSCoopSyncVFS is the mode its docs recommend for Safari, and it supports several open tabs.
 */
export const powerSync = new PowerSyncDatabase({
  schema: appSchema,
  database: { dbFilename: 'money-tale.db', vfs: WASQLiteVFS.OPFSCoopSyncVFS },
})

export const db = wrapPowerSyncWithKysely<Database>(powerSync)

let opening: Promise<void> | undefined

/** Opens the database and updates its data. Safe to call more than once. */
export function openDatabase() {
  opening ??= (async () => {
    await powerSync.init()
    await powerSync.writeTransaction((tx) => runMigrations(tx))
  })()
  return opening
}
