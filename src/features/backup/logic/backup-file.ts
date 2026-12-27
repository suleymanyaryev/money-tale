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
