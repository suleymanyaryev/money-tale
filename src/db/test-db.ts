import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import type { MigrationTx } from './migrations'
import { appSchema } from './schema'

/** SQLite types of the PowerSync column types. */
const sqlTypes: Record<string, string> = { TEXT: 'TEXT', INTEGER: 'INTEGER', REAL: 'REAL' }

function sqlType(table: string, column: { name: string; type?: string }) {
  const type = column.type && sqlTypes[column.type]
  if (!type) throw new Error(`Column ${table}.${column.name} has no usable type: ${column.type}`)
  return type
}

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`

/**
 * Creates every table of `appSchema` the way PowerSync exposes it: the rows live in a table
 * stored under the `local_` name, and queries go through a view with the plain name. Writes to
 * the view are forwarded by triggers, so an upsert fails exactly as it does in the app.
 *
 * A new table or column in the schema needs no change here. This is an approximation: PowerSync
 * keeps the columns in one JSON field and adds indexes.
 */
function createTables(sqlite: DatabaseSync) {
  for (const table of appSchema.tables) {
    const viewName = table.viewName
    const stored = quote(table.name)
    const view = quote(viewName)
    const names = ['id', ...table.columns.map((column) => column.name)].map((name) => quote(name))
    const columns = table.columns.map(
      (column) => `${quote(column.name)} ${sqlType(table.name, column)}`,
    )
    const read = [
      'id',
      ...table.columns.map(
        (column) => `CAST(${quote(column.name)} AS ${sqlType(table.name, column)})`,
      ),
    ]
    const values = names.map((name) => `NEW.${name}`).join(', ')
    const assignments = names.map((name) => `${name} = NEW.${name}`).join(', ')

    sqlite.exec(`
      CREATE TABLE ${stored} (id TEXT PRIMARY KEY, ${columns.join(', ')});
      CREATE VIEW ${view} (${names.join(', ')}) AS SELECT ${read.join(', ')} FROM ${stored};
      CREATE TRIGGER ${quote(`${viewName}_insert`)} INSTEAD OF INSERT ON ${view}
        BEGIN INSERT INTO ${stored} (${names.join(', ')}) VALUES (${values}); END;
      CREATE TRIGGER ${quote(`${viewName}_update`)} INSTEAD OF UPDATE ON ${view}
        BEGIN UPDATE ${stored} SET ${assignments} WHERE id = OLD.id; END;
      CREATE TRIGGER ${quote(`${viewName}_delete`)} INSTEAD OF DELETE ON ${view}
        BEGIN DELETE FROM ${stored} WHERE id = OLD.id; END;
    `)
  }
}

/** A failing statement must reject the promise, as in the real database, not throw at the call. */
const settle = <T>(run: () => T) => Promise.try(run)

/** In-memory SQLite with the tables of `appSchema`, for tests. */
export function testDb() {
  const sqlite = new DatabaseSync(':memory:')
  createTables(sqlite)
  const tx: MigrationTx = {
    execute: (sql, params = []) =>
      settle(() => sqlite.prepare(sql).run(...(params as SQLInputValue[]))),
    getOptional: <T>(sql: string, params: unknown[] = []) =>
      settle(
        () => (sqlite.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined) ?? null,
      ),
    getAll: <T>(sql: string, params: unknown[] = []) =>
      settle(() => sqlite.prepare(sql).all(...(params as SQLInputValue[])) as T[]),
  }
  return tx
}
