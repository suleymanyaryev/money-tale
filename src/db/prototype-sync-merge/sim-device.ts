// PROTOTYPE. Several devices in one process, each an in-memory SQLite with the tables, views and
// triggers as PowerSync makes them (copied from what browser/probe.ts prints). The app's own write
// code runs on whichever device is current.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { DummyDriver, Kysely, SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from 'kysely'
import { vi } from 'vitest'
import type { WriteTx } from '../migrations'
import { runMigrations } from '../migrations'
import { appSchema, type Database } from '../schema'
import { apply, asSave, collect, install, stored, tracked, type Change, type Rules } from './sync-core'

const now = 'now_ms()'
export let current: Device
export const time = { ms: Date.parse('2026-12-18T07:00:00Z') }

export class Device {
  sqlite = new DatabaseSync(':memory:')
  sent = 0
  repairs: string[] = []
  constructor(
    public name: string,
    public rules: Rules,
    public skew = 0,
  ) {
    this.sqlite.function('now_ms', () => time.ms + this.skew)
    for (const t of appSchema.tables) {
      const cols = t.columns.map((c) => c.name)
      const json = `json_object(${cols.map((c) => `'${c}', NEW."${c}"`).join(', ')})`
      const table = `ps_data_local__${t.name}`
      this.sqlite.exec(`
        CREATE TABLE ${table}(id TEXT PRIMARY KEY NOT NULL, data TEXT);
        ${cols.filter((c) => c.endsWith('_id')).map((c) => `CREATE INDEX ${table}_${c} ON ${table}(CAST(json_extract(data, '$.${c}') as TEXT));`).join('\n')}
        CREATE VIEW ${t.viewName}(id, ${cols.join(', ')}) AS SELECT id, ${t.columns.map((c) => `CAST(json_extract(data, '$.${c.name}') as ${c.type})`).join(', ')} FROM ${table};
        CREATE TRIGGER v_d_${t.viewName} INSTEAD OF DELETE ON ${t.viewName} BEGIN DELETE FROM ${table} WHERE id = OLD.id; END;
        CREATE TRIGGER v_i_${t.viewName} INSTEAD OF INSERT ON ${t.viewName} BEGIN INSERT INTO ${table} SELECT NEW.id, ${json}; END;
        CREATE TRIGGER v_u_${t.viewName} INSTEAD OF UPDATE ON ${t.viewName} BEGIN UPDATE ${table} SET data = ${json} WHERE id = NEW.id; END;`)
    }
  }
  tx: WriteTx = {
    execute: async (sql, params = []) =>
      this.sqlite.prepare(sql).run(...(params as SQLInputValue[])),
    getOptional: async <T>(sql: string, params: unknown[] = []) =>
      (this.sqlite.prepare(sql).get(...(params as SQLInputValue[])) as T | undefined) ?? null,
    getAll: async <T>(sql: string, params: unknown[] = []) =>
      this.sqlite.prepare(sql).all(...(params as SQLInputValue[])) as T[],
  }
  async transaction<T>(work: (tx: WriteTx) => Promise<T>) {
    this.sqlite.exec('BEGIN')
    try {
      const result = await work(this.tx)
      this.sqlite.exec('COMMIT')
      return result
    } catch (error) {
      this.sqlite.exec('ROLLBACK')
      throw error
    }
  }
  /** Makes this the device the app's code writes to, with its own clock. */
  use() {
    current = this
    vi.setSystemTime(time.ms + this.skew)
    return this
  }
  async run<T>(work: () => Promise<T>) {
    this.use()
    return work()
  }
  async send() {
    const { changes, last } = await collect(this.tx, this.sent)
    this.sent = last
    return changes
  }
  async receive(changes: Change[]) {
    this.use()
    const done = await this.transaction((tx) => apply(tx, changes, this.rules, now))
    this.repairs.push(...done.map((r) => `${r.table}: ${r.what}`))
    return done
  }
  dump() {
    return Object.fromEntries(
      tracked.map((t) => [
        t,
        Object.fromEntries(
          this.sqlite.prepare(`SELECT id, data FROM ${stored(t)} ORDER BY id`).all().map((r) => [r.id, r.data]),
        ),
      ]),
    ) as Record<string, Record<string, string>>
  }
  rows<T = Record<string, unknown>>(sql: string) {
    return this.sqlite.prepare(sql).all() as T[]
  }
}

/** All start from one state, as after a join. */
export async function devices(names: string[], rules: Rules, skews: number[] = []) {
  const first = new Device(names[0]!, rules, skews[0])
  await first.transaction((tx) => runMigrations(tx))
  const all = [first]
  for (const [i, name] of names.slice(1).entries()) {
    const d = new Device(name, rules, skews[i + 1])
    for (const t of appSchema.tables) {
      for (const r of first.sqlite.prepare(`SELECT id, data FROM ps_data_local__${t.name}`).all()) {
        d.sqlite.prepare(`INSERT INTO ps_data_local__${t.name} VALUES (?, ?)`).run(r.id!, r.data!)
      }
    }
    all.push(d)
  }
  for (const d of all) await install(d.tx, d.name, rules, now)
  return all
}

/** Replaces '../database', as `databaseMock` of test-db does. */
export const simDatabase = () => ({
  powerSync: {
    writeTransaction: <T>(work: (tx: WriteTx) => Promise<T>) => {
      const d = current
      return d.transaction((tx) => asSave(tx, d.rules, () => work(tx), now))
    },
    getOptional: (sql: string, p?: unknown[]) => current.tx.getOptional(sql, p),
    getAll: (sql: string, p?: unknown[]) => current.tx.getAll(sql, p),
  },
  db: new Kysely<Database>({
    dialect: {
      createAdapter: () => new SqliteAdapter(),
      createDriver: () => new DummyDriver(),
      createIntrospector: (db) => new SqliteIntrospector(db),
      createQueryCompiler: () => new SqliteQueryCompiler(),
    },
  }),
})

/** What the app's write code guarantees on one device. Empty when it all holds. */
export function problems(d: Device) {
  const found: string[] = []
  const check = (what: string, sql: string) => {
    const n = d.rows(sql).length
    if (n) found.push(`${what} (${n})`)
  }
  for (const [from, col, to] of [
    ['transactions', 'wallet_id', 'wallets'], ['transactions', 'category_id', 'categories'],
    ['transactions', 'item_id', 'items'], ['transactions', 'product_id', 'products'],
    ['transactions', 'event_id', 'events'], ['transactions', 'shop_id', 'shops'],
    ['transactions', 'receipt_id', 'receipts'], ['receipts', 'wallet_id', 'wallets'],
    ['receipts', 'shop_id', 'shops'], ['products', 'item_id', 'items'],
    ['items', 'parent_id', 'items'], ['categories', 'parent_id', 'categories'],
    ['transaction_people', 'person_id', 'people'], ['transaction_tags', 'tag_id', 'tags'],
    ['receipt_people', 'person_id', 'people'], ['receipt_tags', 'tag_id', 'tags'],
    ['transaction_people', 'transaction_id', 'transactions'], ['transaction_tags', 'transaction_id', 'transactions'],
    ['receipt_people', 'receipt_id', 'receipts'], ['receipt_tags', 'receipt_id', 'receipts'],
  ]) {
    check(`${from}.${col} names a missing row`, `SELECT 1 FROM ${from} f WHERE ${col} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${to} WHERE id = f.${col})`)
  }
  check('receipt with no lines', 'SELECT 1 FROM receipts r WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE receipt_id = r.id)')
  check('line with another date or shop than its receipt', 'SELECT 1 FROM transactions t JOIN receipts r ON r.id = t.receipt_id WHERE t.date IS NOT r.date OR t.shop_id IS NOT r.shop_id')
  check('line with another item than its product', 'SELECT 1 FROM transactions t JOIN products p ON p.id = t.product_id WHERE t.item_id IS NOT p.item_id')
  check('same tag twice on one transaction', 'SELECT 1 FROM transaction_tags GROUP BY transaction_id, tag_id HAVING count(*) > 1')
  check('same person twice on one transaction', 'SELECT 1 FROM transaction_people GROUP BY transaction_id, person_id HAVING count(*) > 1')
  check('debt without exactly one person', "SELECT 1 FROM transactions t WHERE category_id = 'debt' AND (SELECT count(*) FROM transaction_people WHERE transaction_id = t.id) <> 1")
  for (const t of ['items', 'categories']) {
    check(`${t} more than two levels deep`, `SELECT 1 FROM ${t} a JOIN ${t} b ON b.id = a.parent_id WHERE b.parent_id IS NOT NULL`)
  }
  check('two lines in one place of a receipt', 'SELECT 1 FROM transactions WHERE receipt_id IS NOT NULL GROUP BY receipt_id, position HAVING count(*) > 1')
  const transfers = new Map<string, Database['transactions'][]>()
  for (const r of d.rows<Database['transactions']>('SELECT * FROM transactions WHERE transfer_id IS NOT NULL')) {
    transfers.set(r.transfer_id!, [...(transfers.get(r.transfer_id!) ?? []), r])
  }
  const currency = new Map(d.rows<{ id: string; currency: string }>('SELECT id, currency FROM wallets').map((w) => [w.id, w.currency]))
  for (const rows of transfers.values()) {
    const halves = rows.filter((r) => r.category_id === 'transfer')
    const out = halves.find((r) => r.amount < 0)
    const into = halves.find((r) => r.amount > 0)
    const fee = rows.filter((r) => r.category_id === 'commission')
    if (halves.length !== 2 || !out || !into) found.push('transfer without two halves')
    else if (out.date !== into.date || out.note !== into.note) found.push('transfer halves differ in date or note')
    else if (out.wallet_id === into.wallet_id) found.push('transfer from a wallet to itself')
    else if (currency.get(out.wallet_id) === currency.get(into.wallet_id) && out.amount !== -into.amount) found.push('transfer halves differ in amount')
    if (fee.length > 1) found.push('transfer with two fees')
    if (out && fee.some((f) => f.wallet_id !== out.wallet_id || f.date !== out.date)) found.push('fee in another wallet or on another day')
  }
  return found
}
