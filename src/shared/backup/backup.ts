export interface BackupData {
  databaseVersion: number
  tables: Record<string, Record<string, unknown>[]>
}

/** What a good file holds. It may lack a table or a column of the app's. */
export interface Backup extends BackupData {
  createdAt: string
}
