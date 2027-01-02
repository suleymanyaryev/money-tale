import type { BackupData } from '@/shared/backup/backup'

export function backupText(
  { databaseVersion, tables }: BackupData,
  { appVersion, createdAt }: { appVersion: string; createdAt: string },
) {
  const file = { format: 'money-tale-backup', databaseVersion, appVersion, createdAt, tables }
  return JSON.stringify(file, undefined, 2)
}

export const backupFileName = (today: string) => `money-tale-${today}.json`
export const backupFilePattern = /^money-tale-\d{4}-\d{2}-\d{2}\.json$/

export const safetyCopyName = (today: string) => `money-tale-${today}-before-restore.json`

/**
 * The data as the app before the update wrote it. That app takes no table or column it does not
 * know, and each one that this app added is empty until the data is changed.
 */
export function onlyWritten({ databaseVersion, tables }: BackupData): BackupData {
  const written = Object.entries(tables)
    .filter(([, rows]) => rows.length > 0)
    .map(([table, rows]) => [
      table,
      rows.map((row) =>
        Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null)),
      ),
    ])
  return { databaseVersion, tables: Object.fromEntries(written) as BackupData['tables'] }
}

/** Named after the version that changes the data, so the automatic backup of a day never replaces it. */
export const beforeUpdateFileName = (appVersion: string) =>
  `money-tale-before-update-${appVersion}.json`
const beforeUpdatePattern = /^money-tale-before-update-(\d+)\.(\d+)\.(\d+)\.json$/

const keptBeforeUpdate = 3

/** The files from before an update that are no longer kept: all but those of the newest versions. */
export const oldBeforeUpdateBackups = (names: string[]) =>
  names
    .filter((name) => beforeUpdatePattern.test(name))
    .toSorted((a, b) => compareParts(versionOf(a), versionOf(b)))
    .slice(0, -keptBeforeUpdate)

const versionOf = (name: string) => beforeUpdatePattern.exec(name)!.slice(1).map(Number)

function compareParts(a: number[], b: number[]) {
  const at = a.findIndex((part, index) => part !== b[index])
  return at === -1 ? 0 : a[at]! - b[at]!
}
