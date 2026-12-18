import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { MigrationTx } from './migrations'

/** In-memory SQLite with the same tables as the app, for tests. */
export function testDb() {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(`
    CREATE TABLE app_meta (id TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE settings (id TEXT PRIMARY KEY, value TEXT);
  `)
  const tx: MigrationTx = {
    execute: (sql, params = []) =>
      Promise.resolve(sqlite.prepare(sql).run(...(params as SQLInputValue[]))),
    getOptional: <T>(sql: string, params: unknown[] = []) =>
      Promise.resolve(
        (sqlite.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined) ?? null,
      ),
  }
  return tx
}
