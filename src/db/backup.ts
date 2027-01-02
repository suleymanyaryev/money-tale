import { sql } from 'kysely'
import type { Backup, BackupData } from '@/shared/backup/backup'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { db, powerSync } from './database'
import { openKey } from './header-uses'
import { migrations, readVersion, runMigrations, setMeta } from './migrations'
import { appSchema } from './schema'
import { listWalletKey, quickLineTextKey, rememberedWalletKey } from './setting-keys'
import { metaQuery, readSetting, saveSetting, settingQuery, writeSetting } from './settings'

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

const lastBackupKey = 'last-backup-at'
const changedKey = 'changed-since-backup'
const lastAutomaticBackupKey = 'last-automatic-backup-at'
const automaticChangedKey = 'changed-since-automatic-backup'
const reminderDaysKey = 'backup-reminder-days'
const backupFolderKey = 'automatic-backup-folder'
const takenFolderKey = 'automatic-backup-taken-folder'

// The automatic mark while its file is being written. It counts as on, as anything but '0' does.
const writing = 'writing'

/** The one from before an update is an extra file: it sets no mark and is not the last backup. */
export type BackupKind = 'manual' | 'automatic' | 'before-update'

/**
 * One write reads the tables and sets the flag, so the file is one moment of the data, and a
 * change that the file lacks is noted again after it. An automatic backup turns no flag off until
 * its file is written, so that it is still due if the app ends during the write.
 */
export function takeBackupData(kind: BackupKind = 'manual') {
  return powerSync.writeTransaction(async (tx) => {
    const tables: BackupData['tables'] = {}
    for (const { viewName } of backupTables) {
      tables[viewName] = await tx.getAll<Record<string, unknown>>(`SELECT * FROM ${viewName}`)
    }
    const wasChanged = (await readSetting(tx, changedKey)) === '1'
    if (kind === 'manual') {
      await writeSetting(tx, changedKey, '0')
    } else if (kind === 'automatic') {
      await writeSetting(tx, automaticChangedKey, writing)
    }
    return { databaseVersion: await readVersion(tx), tables, wasChanged }
  })
}

export const noteChange = () => saveSetting(changedKey, '1')

export const saveLastBackup = (madeAt: string) => saveSetting(lastBackupKey, madeAt)

export const saveLastAutomaticBackup = (madeAt: string) =>
  powerSync.writeTransaction(async (tx) => {
    await writeSetting(tx, lastAutomaticBackupKey, madeAt)
    await writeSetting(tx, lastBackupKey, madeAt)
    // A change or a restore since the data was read has set the mark again.
    if ((await readSetting(tx, automaticChangedKey)) !== writing) {
      return
    }
    await writeSetting(tx, automaticChangedKey, '0')
    await writeSetting(tx, changedKey, '0')
  })

/**
 * A write to a table that a backup holds is a change since the last backup. `app_meta` is written
 * only by a restore and by the start of the app, and neither is a change of the user's.
 */
export function watchForChanges() {
  return powerSync.onChangeWithCallback(
    {
      onChange: async ({ changedTables }) => {
        if (changedTables.every((name) => !name.endsWith('local_app_meta'))) {
          await powerSync.writeTransaction(async (tx) => {
            await writeSetting(tx, changedKey, '1')
            if (isDesktopApp) {
              await writeSetting(tx, automaticChangedKey, '1')
            }
          })
        }
      },
    },
    {
      // PowerSync matches the stored names, not the view names.
      tables: appSchema.tables
        .filter(({ viewName }) => viewName !== 'settings')
        .map(({ name }) => name),
      // It reports the writes of 30 ms as one by default, and one of them may be a restore.
      throttleMs: 0,
    },
  )
}

/** A restore counts here, as the restored data has to reach the automatic backup too. */
export function onDataChange(listener: () => void) {
  return powerSync.onChangeWithCallback(
    { onChange: listener },
    { tables: backupTables.map(({ name }) => name) },
  )
}

// The user's own rows. An app with none is empty, though it has its categories and units.
const userRows = 'SELECT 1 FROM wallets UNION ALL SELECT 1 FROM transactions'

export async function holdsNoData() {
  return (await powerSync.getOptional(`${userRows} LIMIT 1`)) === null
}

/** Each may name rows that the restore removes. */
const forgotten = [rememberedWalletKey, listWalletKey, quickLineTextKey, openKey]

// One write, so a failure changes nothing.
export function restoreBackup({ databaseVersion, createdAt, tables }: Backup, list = migrations) {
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
    if (isDesktopApp) {
      await writeSetting(tx, automaticChangedKey, '1')
    }
    for (const key of forgotten) {
      await tx.execute('DELETE FROM settings WHERE id = ?', [key])
    }
  })
}

export const lastBackupQuery = settingQuery(lastBackupKey)
export const reminderDaysQuery = settingQuery(reminderDaysKey)
export const saveReminderDays = (days: string) => saveSetting(reminderDaysKey, days)

/** In one row, so that the reminder is never worked out from some of it. */
export const reminderQuery = db.selectNoFrom([
  lastBackupQuery.as('lastBackupAt'),
  reminderDaysQuery.as('days'),
  settingQuery(changedKey).as('changed'),
  metaQuery('created_at').as('createdAt'),
  sql<number>`EXISTS (${sql.raw(userRows)})`.as('holdsData'),
])

export const lastAutomaticBackupQuery = settingQuery(lastAutomaticBackupKey)

export const backupFolderQuery = settingQuery(backupFolderKey)
export const saveBackupFolder = (folder: string) => saveSetting(backupFolderKey, folder)

export const readAutomaticBackupState = async () => ({
  // Data from before the first automatic backup has no mark yet, and is in no file.
  changed: (await readSetting(powerSync, automaticChangedKey)) !== '0',
  lastAutomaticBackupAt: await readSetting(powerSync, lastAutomaticBackupKey),
  chosenFolder: await readSetting(powerSync, backupFolderKey),
  holdsData: !(await holdsNoData()),
})

/** The folder of the profile inside the backup folder, as the `backup` feature writes it. */
export const takenFolderQuery = settingQuery(takenFolderKey)
export const readTakenFolder = () => readSetting(powerSync, takenFolderKey)
export const saveTakenFolder = (taken: string) => saveSetting(takenFolderKey, taken)

export const readLastBackup = () => readSetting(powerSync, lastBackupKey)
