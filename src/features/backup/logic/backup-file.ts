interface BackupData {
  databaseVersion: number
  tables: Record<string, Record<string, unknown>[]>
}

export function backupText(
  { databaseVersion, tables }: BackupData,
  { appVersion, createdAt }: { appVersion: string; createdAt: string },
) {
  const file = { format: 'money-tale-backup', databaseVersion, appVersion, createdAt, tables }
  return JSON.stringify(file, undefined, 2)
}

export const backupFileName = (today: string) => `money-tale-${today}.json`

export const safetyCopyName = (today: string) => `money-tale-${today}-before-restore.json`
