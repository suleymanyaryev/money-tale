import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { DummyDriver, Kysely, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely'
import type { WriteTx } from './migrations'
import { appSchema, type Database } from './schema'

/** SQLite types of the PowerSync column types. */
const sqlTypes: Record<string, string> = { TEXT: 'TEXT', INTEGER: 'INTEGER', REAL: 'REAL' }

function sqlType(table: string, column: { name: string; type?: string }) {
  const type = column.type && sqlTypes[column.type]
  if (!type) {
    throw new Error(`Column ${table}.${column.name} has no usable type: ${column.type}`)
  }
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

let latest: ReturnType<typeof makeTx> | undefined

/**
 * In-memory SQLite with the tables of `appSchema`, for tests. The database code under test writes
 * to the last one made, see `databaseMock`.
 */
export function testDb(): WriteTx {
  const sqlite = new DatabaseSync(':memory:')
  createTables(sqlite)
  latest = makeTx(sqlite)
  return latest
}

function makeTx(sqlite: DatabaseSync) {
  const tx: WriteTx & { executeBatch(sql: string, rows: unknown[][]): Promise<unknown> } = {
    execute: (sql, params = []) =>
      settle(() => sqlite.prepare(sql).run(...(params as SQLInputValue[]))),
    executeBatch: (sql, rows) =>
      settle(() => {
        const statement = sqlite.prepare(sql)
        for (const row of rows) {
          statement.run(...(row as SQLInputValue[]))
        }
      }),
    getOptional: <T>(sql: string, params: unknown[] = []) =>
      settle(
        () => (sqlite.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined) ?? null,
      ),
    getAll: <T>(sql: string, params: unknown[] = []) =>
      settle(() => sqlite.prepare(sql).all(...(params as SQLInputValue[])) as T[]),
  }
  return tx
}

let queue: Promise<unknown> = Promise.resolve()

/** One at a time, and a failed one leaves nothing behind, as in the real database. */
function writeTransaction<T>(work: (tx: ReturnType<typeof makeTx>) => Promise<T>) {
  const tx = latest!
  const run = queue.then(async () => {
    await tx.execute('BEGIN')
    try {
      const result = await work(tx)
      await tx.execute('COMMIT')
      return result
    } catch (error) {
      await tx.execute('ROLLBACK')
      throw error
    }
  })
  queue = run.catch(() => {})
  return run
}

/**
 * The real database cannot start under test, so the module './database' is replaced by this:
 * `vi.mock('./database', async () => { const { databaseMock } = await import('./test-db'); return databaseMock() })`.
 */
export function databaseMock() {
  return {
    powerSync: {
      writeTransaction,
      // Queued like a write, so no write lands between its reads.
      readTransaction: writeTransaction,
      getOptional: <T>(sql: string, params?: unknown[]) => latest!.getOptional<T>(sql, params),
      getAll: <T>(sql: string, params?: unknown[]) => latest!.getAll<T>(sql, params),
    },
    // Compiles queries as the app does, without running them.
    db: new Kysely<Database>({
      dialect: {
        createAdapter: () => new SqliteAdapter(),
        createDriver: () => new DummyDriver(),
        createIntrospector: (db) => new SqliteIntrospector(db),
        createQueryCompiler: () => new SqliteQueryCompiler(),
      },
    }),
  }
}
