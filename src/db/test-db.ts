import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import {
  DummyDriver,
  Kysely,
  SqliteAdapter,
  SqliteIntrospector,
  SqliteQueryCompiler,
  type CompiledQuery,
  type DatabaseConnection,
} from 'kysely'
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

// Triggers, because a rollback undoes what they noted too.
function noteChanges(sqlite: DatabaseSync) {
  sqlite.exec('CREATE TEMP TABLE changed (name TEXT)')
  for (const { name } of appSchema.tables) {
    for (const event of ['INSERT', 'UPDATE', 'DELETE']) {
      sqlite.exec(`
        CREATE TEMP TRIGGER ${quote(`${name}_${event}_noted`)} AFTER ${event} ON ${quote(name)}
        BEGIN INSERT INTO changed VALUES ('ps_data_local__${name}'); END
      `)
    }
  }
}

/** A failing statement must reject the promise, as in the real database, not throw at the call. */
const settle = <T>(run: () => T) => Promise.try(run)

let latest: ReturnType<typeof makeTx> | undefined
let database: DatabaseSync
let listeners: Set<(changed: string[]) => void>

/**
 * In-memory SQLite with the tables of `appSchema`, for tests. The database code under test writes
 * to the last one made, see `databaseMock`.
 */
export function testDb(): WriteTx {
  const sqlite = new DatabaseSync(':memory:')
  createTables(sqlite)
  noteChanges(sqlite)
  database = sqlite
  listeners = new Set()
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

/** The writes of the app go through `writeTransaction`, never through a query of `db`. */
class ReadingDriver extends DummyDriver {
  override acquireConnection() {
    const connection: DatabaseConnection = {
      executeQuery: async <R>({ sql, parameters }: CompiledQuery) => ({
        rows: await latest!.getAll<R>(sql, [...parameters]),
      }),
      streamQuery: () => {
        throw new Error('No query of the app is streamed.')
      },
    }
    return Promise.resolve(connection)
  }
}

let queue: Promise<unknown> = Promise.resolve()

/** One at a time, and a failed one leaves nothing behind, as in the real database. */
function writeTransaction<T>(work: (tx: ReturnType<typeof makeTx>) => Promise<T>) {
  const tx = latest!
  const run = queue.then(async () => {
    await tx.execute('BEGIN')
    await tx.execute('DELETE FROM changed')
    try {
      const result = await work(tx)
      await tx.execute('COMMIT')
      report()
      return result
    } catch (error) {
      await tx.execute('ROLLBACK')
      throw error
    }
  })
  queue = run.catch(() => {})
  return run
}

function report() {
  const rows = database.prepare('SELECT DISTINCT name FROM changed').all()
  for (const listener of listeners) {
    listener(rows.map((row) => row.name as string))
  }
}

/**
 * As PowerSync reports changes: after a write has committed, by the stored names of its tables, so
 * a view name matches nothing. Only writes of a transaction are seen here, each on its own, while
 * PowerSync may report several as one.
 */
function onChangeWithCallback(
  handler: { onChange: (event: { changedTables: string[] }) => unknown },
  { tables }: { tables: string[] },
) {
  const watched = new Set(tables.flatMap((table) => [table, `ps_data_local__${table}`]))
  const listener = (changed: string[]) => {
    const changedTables = changed.filter((name) => watched.has(name))
    if (changedTables.length > 0) {
      void handler.onChange({ changedTables })
    }
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The real database cannot start under test, so the module './database' is replaced by this:
 * `vi.mock('./database', async () => { const { databaseMock } = await import('./test-db'); return databaseMock() })`.
 */
export function databaseMock() {
  return {
    powerSync: {
      writeTransaction,
      getOptional: <T>(sql: string, params?: unknown[]) => latest!.getOptional<T>(sql, params),
      getAll: <T>(sql: string, params?: unknown[]) => latest!.getAll<T>(sql, params),
      onChangeWithCallback,
    },
    // Compiles queries as the app does, and runs those that only read.
    db: new Kysely<Database>({
      dialect: {
        createAdapter: () => new SqliteAdapter(),
        createDriver: () => new ReadingDriver(),
        createIntrospector: (db) => new SqliteIntrospector(db),
        createQueryCompiler: () => new SqliteQueryCompiler(),
      },
    }),
  }
}
