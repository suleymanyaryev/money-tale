import { insertStartingCategories } from './starting-categories'

/** The part of a write transaction that the database code uses, so a test can pass its own. */
export interface WriteTx {
  execute(sql: string, params?: unknown[]): Promise<unknown>
  getOptional<T>(sql: string, params?: unknown[]): Promise<T | null>
  getAll<T>(sql: string, params?: unknown[]): Promise<T[]>
}

export interface Migration {
  version: number
  up(tx: WriteTx): Promise<void>
}

/**
 * Changes to stored data, oldest first. New tables and columns only need src/db/schema.ts.
 * Add an entry here when existing rows must change. Never edit an entry that has been released.
 */
export const migrations: Migration[] = [
  {
    version: 1,
    up: async (tx) => {
      await setMeta(tx, 'created_at', new Date().toISOString())
    },
  },
  { version: 2, up: insertStartingCategories },
  {
    version: 3,
    up: async (tx) => {
      const now = new Date().toISOString()
      for (const measure of ['kg', 'g', 'l', 'ml', 'm', 'm2']) {
        await tx.execute(
          'INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
          [measure, measure, now, now],
        )
      }
    },
  },
  {
    version: 4,
    up: async (tx) => {
      const now = new Date().toISOString()
      for (const [id, name, kind, icon] of [
        ['transfer', 'Transfer', null, 'repeat'],
        ['commission', 'Commission', 'expense', 'percent'],
      ]) {
        await tx.execute(
          'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, 0, ?, ?)',
          [id, name, kind, icon, 'slate', now, now],
        )
      }
    },
  },
  {
    version: 5,
    up: async (tx) => {
      const now = new Date().toISOString()
      for (const [id, name, icon, color] of [
        ['debt', 'Debt', 'handshake', 'indigo'],
        ['correction', 'Correction', 'coins', 'slate'],
      ]) {
        await tx.execute(
          'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, NULL, NULL, ?, ?, 0, ?, ?)',
          [id, name, icon, color, now, now],
        )
      }
    },
  },
]

export class DatabaseTooNewError extends Error {
  override name = 'DatabaseTooNewError'
  constructor() {
    super('Your data was saved by a newer version of Money Tale. Reload to get that version.')
  }
}

/** PowerSync tables are views, which do not support upserts. */
export async function setMeta(tx: WriteTx, key: string, value: string) {
  const row = await tx.getOptional('SELECT id FROM app_meta WHERE id = ?', [key])
  await (row
    ? tx.execute('UPDATE app_meta SET value = ? WHERE id = ?', [value, key])
    : tx.execute('INSERT INTO app_meta (id, value) VALUES (?, ?)', [key, value]))
}

export async function readVersion(tx: WriteTx) {
  const row = await tx.getOptional<{ value: string }>('SELECT value FROM app_meta WHERE id = ?', [
    'schema_version',
  ])
  return row ? Number(row.value) : 0
}

/** Whether opening the database will change its stored data. One that is too new is left to `runMigrations`. */
export async function needsMigration(tx: WriteTx, list: Migration[] = migrations) {
  return (await readVersion(tx)) < (list.at(-1)?.version ?? 0)
}

/** Run inside one write transaction, so a failure changes nothing and two tabs can't both migrate. */
export async function runMigrations(tx: WriteTx, list: Migration[] = migrations) {
  const current = await readVersion(tx)
  const latest = list.at(-1)?.version ?? 0
  if (current > latest) {
    throw new DatabaseTooNewError()
  }
  if (current === latest) {
    return
  }

  for (const migration of list) {
    if (migration.version > current) {
      await migration.up(tx)
    }
  }
  await setMeta(tx, 'schema_version', String(latest))
}
