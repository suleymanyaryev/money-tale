import { wrapPowerSyncWithKysely } from '@powersync/kysely-driver'
import { PowerSyncDatabase, WASQLiteVFS } from '@powersync/web'
import { endWorkersOfKeptPages } from '@/shared/desktop/end-workers-of-kept-pages'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { setWaitForWrites } from '@/shared/profile/pending-writes'
import { tabProfile } from '@/shared/profile/tab-profile'
import { needsMigration, runMigrations } from './migrations'
import { appSchema, type Database } from './schema'

/**
 * The local SQLite database of the profile this tab has open. `connect()` is never called, so
 * nothing leaves the device.
 *
 * The file of an existing profile never changes, nor does `vfs`: PowerSync does not move data
 * between files or storage modes. OPFSCoopSyncVFS is the mode its docs recommend for Safari, and it
 * supports several open tabs.
 */
const { file, encryption } = tabProfile()!

// Before the database, which makes a worker.
if (isDesktopApp) {
  endWorkersOfKeptPages()
}

export const powerSync = new PowerSyncDatabase({
  schema: appSchema,
  // With a key, the file is encrypted. Without one, PowerSync loads the SQLite with no cipher.
  database: { dbFilename: file, vfs: WASQLiteVFS.OPFSCoopSyncVFS, encryptionKey: encryption?.key },
})

export const db = wrapPowerSyncWithKysely<Database>(powerSync)

// Writes take the lock in turn, so an empty one is done only once those before it are.
setWaitForWrites(() => powerSync.writeTransaction(() => Promise.resolve()))

let opening: Promise<void> | undefined

/**
 * Opens the database and updates its data. Safe to call more than once. `beforeUpdate` runs first
 * when the stored data has to change, and a failure of it leaves the data as it was.
 */
export function openDatabase(beforeUpdate?: () => Promise<void>) {
  opening ??= (async () => {
    await powerSync.init()
    if (beforeUpdate && (await powerSync.writeTransaction((tx) => needsMigration(tx)))) {
      await beforeUpdate()
    }
    await powerSync.writeTransaction((tx) => runMigrations(tx))
  })()
  return opening
}
