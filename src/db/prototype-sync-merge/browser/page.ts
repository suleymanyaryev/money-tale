// PROTOTYPE: what run.ts calls in the page.
import { Schema, PowerSyncDatabase, Table, WASQLiteVFS, column } from '@powersync/web'
import { runMigrations } from '../../migrations'
import { appSchema } from '../../schema'
import { apply, applySnapshot, asSave, collect, fixedRules, install, quietly, stored, takeSnapshot, tracked, type Change } from '../sync-core'

/** The app's schema with one more column on tags and one more table, as a later version would have. */
const nextSchema = () => {
  const columns = { integer: column.integer, real: column.real, text: column.text }
  return new Schema({
    ...Object.fromEntries(
      appSchema.tables.map((t) => [
        t.name,
        new Table(
          {
            ...Object.fromEntries(t.columns.map((c) => [c.name, columns[c.type!.toLowerCase() as 'text']])),
            ...(t.viewName === 'tags' && { colour: column.text }),
          },
          { localOnly: true, viewName: t.viewName, indexes: Object.fromEntries(t.indexes.map((i) => [i.name, i.columns.map((c) => c.name)])) },
        ),
      ]),
    ),
    local_goals: new Table({ name: column.text }, { localOnly: true, viewName: 'goals' }),
  })
}
const dbs = new Map<string, PowerSyncDatabase>()
const proto = {
  tracked,
  async open(file: string, next = false) {
    const db = new PowerSyncDatabase({ schema: next ? nextSchema() : appSchema, database: { dbFilename: file, vfs: WASQLiteVFS.OPFSCoopSyncVFS } })
    await db.init()
    dbs.set(file, db)
    return db
  },
  async start(file: string, device: string) {
    const db = await proto.open(file)
    await db.writeTransaction((tx) => runMigrations(tx))
    await db.writeTransaction((tx) => install(tx, device, fixedRules))
  },
  db: (file: string) => dbs.get(file)!,
  all: (file: string, sql: string) => dbs.get(file)!.getAll<Record<string, unknown>>(sql),
  run: (file: string, sql: string, params: unknown[] = []) => dbs.get(file)!.writeTransaction((tx) => asSave(tx, fixedRules, () => tx.execute(sql, params)).then(() => undefined)),
  /** What sync_rows got since `seq`, as "table event-kind". */
  since: (file: string, seq: number) => dbs.get(file)!.getAll<{ table_name: string; deleted: number }>('SELECT table_name, row_id, deleted, version FROM sync_rows WHERE seq > ? ORDER BY seq', [seq]),
  seq: async (file: string) => (await dbs.get(file)!.get<{ seq: number }>('SELECT seq FROM sync_state')).seq,
  quietRollback: async (file: string) => {
    const db = dbs.get(file)!
    await db.writeTransaction(async (tx) => { await quietly(tx, async () => { await tx.execute("INSERT INTO tags (id, name) VALUES ('rolled-back', 'x')"); throw new Error('stop') }) }).catch(() => {})
    return db.get('SELECT quiet, (SELECT count(*) FROM tags WHERE id = \'rolled-back\') AS left_behind FROM sync_state')
  },
  /** Holds a quiet transaction open while another tab writes. */
  holdQuiet: (file: string, ms: number) => dbs.get(file)!.writeTransaction((tx) => quietly(tx, async () => { await tx.execute("INSERT INTO tags (id, name) VALUES ('remote-tag', 'remote')"); await new Promise((r) => setTimeout(r, ms)) })),
  async fill(file: string) {
    const db = dbs.get(file)!
    const cats = await db.getAll<{ id: string }>("SELECT id FROM categories WHERE kind = 'expense'")
    const at = '2026-12-01T00:00:00.000Z'
    const id = () => crypto.randomUUID()
    const wallets = [id(), id()]; const items = Array.from({ length: 240 }, id); const tags = Array.from({ length: 10 }, id); const shops = Array.from({ length: 40 }, id)
    const of = <T,>(list: T[], i: number) => list[(i * 7919) % list.length]!
    await db.writeTransaction((tx) => asSave(tx, fixedRules, async () => {
      for (const w of wallets) await tx.execute('INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, ?, ?)', [w, w.slice(0, 5), 'TMT', at, at])
      for (const [t, ids] of [['items', items], ['tags', tags], ['shops', shops]] as const) await tx.executeBatch(`INSERT INTO ${t} (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)`, ids.map((x) => [x, x.slice(0, 8), at, at]))
      const ids = Array.from({ length: 20_000 }, id)
      await tx.executeBatch('INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, shop_id, note, to_finish, created_at, updated_at, rate_typed) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, 0, ?, ?, 0)',
        ids.map((x, i) => [x, `202${2 + (i % 5)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`, of(wallets, i), -(i % 9999) - 1, of(cats, i).id, of(items, i), of(shops, i), i % 3 ? '' : 'was cheaper before', at, at]))
      await tx.executeBatch('INSERT INTO transaction_tags (id, transaction_id, tag_id) VALUES (?, ?, ?)', ids.filter((_, i) => i % 3 === 0).map((x, i) => [id(), x, of(tags, i)]))
    }))
  },
  async time(from: string, to: string) {
    const ms: Record<string, number> = {}
    const timed = async <T,>(name: string, work: () => Promise<T>) => { const t = performance.now(); const r = await work(); ms[name] = Math.round(performance.now() - t); return r }
    const [src, dst] = [dbs.get(from)!, dbs.get(to)!]
    const text = await timed('make', () => src.writeTransaction((tx) => takeSnapshot(tx)))
    const zip = await timed('gzip', async () => new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    const sealed = await timed('encrypt', () => crypto.subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(12) }, key, zip))
    await timed('apply', () => dst.writeTransaction((tx) => applySnapshot(tx as never, text)))
    const equal = JSON.stringify(await proto.contents(from)) === JSON.stringify(await proto.contents(to))
    const t = (await src.get<{ id: string }>('SELECT id FROM transactions LIMIT 1')).id
    const before = await proto.seq(from)
    await timed('one save with the triggers', () => proto.run(from, 'UPDATE transactions SET note = ? WHERE id = ?', ['new', t]))
    const { changes } = await timed('collect one change', () => src.writeTransaction((tx) => collect(tx, before)))
    const repairs = await timed('apply one change, repairs too', () => dst.writeTransaction((tx) => apply(tx, changes, fixedRules)))
    const many: Change[] = (await src.writeTransaction((tx) => collect(tx, 0))).changes.filter((c) => c.table === 'transactions').slice(0, 1000).map((c) => ({ ...c, version: c.version + 1e9 }))
    await timed('apply 1000 changes, repairs too', () => dst.writeTransaction((tx) => apply(tx, many, fixedRules)))
    return { ms, sizeMB: +(text.length / 1e6).toFixed(2), gzipMB: +(zip.byteLength / 1e6).toFixed(2), sealedMB: +(sealed.byteLength / 1e6).toFixed(2), equal, changes: changes.length, repairs: repairs.length }
  },
  contents: async (file: string) => Object.fromEntries(await Promise.all(tracked.map(async (t) => [t, await dbs.get(file)!.getAll(`SELECT id, data FROM ${stored(t)} ORDER BY id`)]))),
}
declare global { interface Window { proto: typeof proto } }
window.proto = Object.assign(proto, { slowest: (f: string): Promise<[number, string][]> => slowest(f) })

/** Which queries of one merge take the time. */
export const slowest = async (file: string) => {
  const db = window.proto.db(file)
  const t = (await db.get<{ id: string }>('SELECT id FROM transactions LIMIT 1')).id
  const times: [number, string][] = []
  await db.writeTransaction((tx) => {
    const timed = <A extends unknown[], R>(f: (sql: string, ...rest: A) => Promise<R>) => async (sql: string, ...rest: A) => {
      const at = performance.now(); const r = await f(sql, ...rest); times.push([Math.round(performance.now() - at), sql.replace(/\s+/g, ' ').trim().slice(0, 150)]); return r
    }
    const data = { table: 'transactions', id: t, version: 8e15, device: 'z', deleted: 0, data: '{"note":"x"}' }
    return apply({ execute: timed((s: string, p?: unknown[]) => tx.execute(s, p)), getAll: timed((s: string, p?: unknown[]) => tx.getAll(s, p)), getOptional: timed((s: string, p?: unknown[]) => tx.getOptional(s, p)) } as never, [data], fixedRules)
  })
  return times.sort((a, b) => b[0] - a[0]).slice(0, 7)
}
