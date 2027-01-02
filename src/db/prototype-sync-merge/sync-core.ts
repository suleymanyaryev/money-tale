// PROTOTYPE, throwaway. The merge of `.scratch/sync-between-devices/spec.md`, with no relay and no
// network. Same SQL in node:sqlite and in PowerSync's database: it works on the stored tables
// `ps_data_local__local_<table>(id, data)`, not on the views.
import type { WriteTx } from '../migrations'
import { appSchema } from '../schema'

export const untracked = new Set(['settings', 'app_meta'])
export const tracked = appSchema.tables.map((t) => t.viewName).filter((n) => !untracked.has(n))
export const stored = (table: string) => `ps_data_local__local_${table}`

/** Switches, so that what the spec says alone can be run against what had to be added. */
export interface Rules {
  /** All rows of one save get one version, so (version, device) names the save. */
  saveVersion: boolean
  /** A write to one row of a transfer stamps its other rows, and a merge keeps one save's rows. */
  wholeTransfers: boolean
  /** A transaction or receipt that comes back brings the links deleted in the same save. */
  linksComeBack: boolean
  /** One link per owner and name, and one person on a debt. */
  singleLinks: boolean
  /** A line takes the date and shop of its receipt, and the item of its product. */
  linesFollow: boolean
  /** A repair gets the version just after the rows that caused it, not the time now, so that it never beats an edit or an undo that this device has not read yet. */
  repairsYield: boolean
}
export const specRules: Rules = {
  saveVersion: false,
  wholeTransfers: false,
  linksComeBack: false,
  singleLinks: false,
  linesFollow: false,
  repairsYield: false,
}
export const fixedRules: Rules = {
  saveVersion: true,
  wholeTransfers: true,
  linksComeBack: true,
  singleLinks: true,
  linesFollow: true,
  repairsYield: true,
}

export interface Change {
  table: string
  id: string
  version: number
  device: string
  deleted: number
  /** The stored JSON. A deletion keeps the last values. */
  data: string
}

/** 1000 versions per millisecond. Stays a safe integer until the year 2255. */
const perMs = 1000
export const realNow = `CAST(unixepoch('subsec') * 1000 AS INTEGER)`

export async function install(tx: WriteTx, device: string, rules: Rules, now = realNow) {
  await tx.execute(
    'CREATE TABLE IF NOT EXISTS sync_state (id INTEGER PRIMARY KEY, device TEXT, clock INTEGER, seq INTEGER, quiet INTEGER, in_save INTEGER)',
  )
  await tx.execute('INSERT OR IGNORE INTO sync_state VALUES (1, ?, 0, 0, 0, 0)', [device])
  await tx.execute(
    'CREATE TABLE IF NOT EXISTS sync_rows (table_name TEXT, row_id TEXT, version INTEGER, device TEXT, deleted INTEGER, seq INTEGER, data TEXT, PRIMARY KEY (table_name, row_id)) WITHOUT ROWID',
  )
  await tx.execute('CREATE INDEX IF NOT EXISTS sync_rows_seq ON sync_rows (seq)')
  await tx.execute(
    'CREATE INDEX IF NOT EXISTS sync_rows_deleted ON sync_rows (table_name) WHERE deleted = 1',
  )
  const tick = `UPDATE sync_state SET seq = seq + 1,
    clock = CASE WHEN in_save THEN clock ELSE max(clock + 1, ${now} * ${perMs}) END;`
  const stamp = (select: string) => `
    INSERT INTO sync_rows (table_name, row_id, version, device, deleted, seq, data) ${select}
    ON CONFLICT (table_name, row_id) DO UPDATE SET version = excluded.version,
      device = excluded.device, deleted = excluded.deleted, seq = excluded.seq, data = excluded.data;`
  for (const table of tracked) {
    const row = (id: string, deleted: number, data: string) =>
      stamp(
        `SELECT '${table}', ${id}, clock, device, ${deleted}, seq, ${data} FROM sync_state WHERE true`,
      )
    // The same expression as PowerSync's index on transfer_id, so that it is used.
    const siblings = (data: string) =>
      table === 'transactions' && rules.wholeTransfers
        ? stamp(`SELECT 'transactions', t.id, s.clock, s.device, 0, s.seq, NULL
          FROM sync_state s, ${stored('transactions')} t
          WHERE json_extract(${data}, '$.transfer_id') IS NOT NULL
            AND CAST(json_extract(t.data, '$.transfer_id') AS TEXT) = json_extract(${data}, '$.transfer_id')`)
        : ''
    const on = (event: string, when: string, body: string) => `
      CREATE TRIGGER sync_${table}_${event} AFTER ${event} ON ${stored(table)}
      WHEN (SELECT quiet FROM sync_state) = 0 ${when} BEGIN ${tick} ${body} END`
    for (const event of ['INSERT', 'UPDATE', 'DELETE']) {
      await tx.execute(`DROP TRIGGER IF EXISTS sync_${table}_${event}`)
    }
    await tx.execute(on('INSERT', '', row('NEW.id', 0, 'NULL') + siblings('NEW.data')))
    await tx.execute(
      on('UPDATE', 'AND OLD.data IS NOT NEW.data', row('NEW.id', 0, 'NULL') + siblings('NEW.data')),
    )
    await tx.execute(on('DELETE', '', row('OLD.id', 1, 'OLD.data') + siblings('OLD.data')))
  }
}

/** Every save of the app goes through this one wrapper. Without it each row gets its own version. */
export async function asSave<T>(tx: WriteTx, rules: Rules, work: () => Promise<T>, now = realNow) {
  if (!rules.saveVersion) {
    return work()
  }
  await tx.execute(
    `UPDATE sync_state SET clock = max(clock + 1, ${now} * ${perMs}), in_save = 1`,
  )
  const result = await work()
  await tx.execute('UPDATE sync_state SET in_save = 0')
  return result
}

/** The flag is a row, written in the same transaction: a rollback undoes it and no other tab sees it. */
export async function quietly<T>(tx: WriteTx, work: () => Promise<T>) {
  await tx.execute('UPDATE sync_state SET quiet = 1')
  const result = await work()
  await tx.execute('UPDATE sync_state SET quiet = 0')
  return result
}

/** This device's own changes after `seq`, as they are now. Rows from others are not sent on. */
export async function collect(tx: WriteTx, after: number) {
  const parts = tracked.map(
    (table) =>
      `SELECT r.table_name AS "table", r.row_id AS id, r.version, r.device, r.deleted, r.seq, CASE WHEN r.deleted THEN r.data ELSE t.data END AS data
       FROM sync_rows r LEFT JOIN ${stored(table)} t ON t.id = r.row_id
       WHERE r.table_name = '${table}' AND r.seq > (SELECT ${Number(after)}) AND r.device = (SELECT device FROM sync_state)`,
  )
  const rows: (Change & { seq: number })[] = []
  for (const part of parts) {
    rows.push(...(await tx.getAll<Change & { seq: number }>(part)))
  }
  const last = (await tx.getOptional<{ seq: number }>('SELECT seq FROM sync_state'))!.seq
  return { changes: rows.map(({ seq: _, ...change }) => change), last }
}

interface Loser {
  table: string
  id: string
  version: number
  device: string
}

/** One SQL transaction: merge, then repair. Returns the repairs made, which are changes of this device. */
export async function apply(tx: WriteTx, changes: Change[], rules: Rules, now = realNow) {
  const beaten: Loser[] = []
  await quietly(tx, async () => {
    for (const c of changes) {
      const mine = await tx.getOptional<Change>(
        'SELECT table_name AS "table", row_id AS id, version, device, deleted FROM sync_rows WHERE table_name = ? AND row_id = ?',
        [c.table, c.id],
      )
      const same = mine?.version === c.version && mine.device === c.device
      const wins =
        !mine || c.version > mine.version || (c.version === mine.version && c.device > mine.device)
      if (mine && !same && mine.deleted !== c.deleted) {
        const [loser, winner] = wins ? [mine, c] : [c, mine]
        if (loser.deleted && !winner.deleted) {
          beaten.push({ table: c.table, id: c.id, version: loser.version, device: loser.device })
        }
      }
      if (!wins) {
        continue
      }
      if (c.deleted) {
        await tx.execute(`DELETE FROM ${stored(c.table)} WHERE id = ?`, [c.id])
      } else {
        await tx.execute(
          `INSERT INTO ${stored(c.table)} (id, data) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data`,
          [c.id, c.data],
        )
      }
      await tx.execute(
        'INSERT OR REPLACE INTO sync_rows (table_name, row_id, version, device, deleted, seq, data) VALUES (?, ?, ?, ?, ?, 0, ?)',
        [c.table, c.id, c.version, c.device, c.deleted, c.deleted ? c.data : null],
      )
    }
    const highest = changes.reduce((max, c) => Math.max(max, c.version), 0)
    await tx.execute('UPDATE sync_state SET clock = max(clock, ?)', [highest])
  })
  return asSave(tx, rules, () => repair(tx, beaten, rules), now)
}

/** Which column of which table names a row of which other table. Nothing in the database enforces it. */
const references: [from: string, column: string, to: string][] = [
  ['transactions', 'wallet_id', 'wallets'],
  ['transactions', 'category_id', 'categories'],
  ['transactions', 'item_id', 'items'],
  ['transactions', 'product_id', 'products'],
  ['transactions', 'event_id', 'events'],
  ['transactions', 'shop_id', 'shops'],
  ['transactions', 'receipt_id', 'receipts'],
  ['transactions', 'unit_id', 'units'],
  ['transactions', 'size_unit_id', 'units'],
  ['receipts', 'wallet_id', 'wallets'],
  ['receipts', 'shop_id', 'shops'],
  ['receipts', 'event_id', 'events'],
  ['products', 'item_id', 'items'],
  ['products', 'unit_id', 'units'],
  ['products', 'size_unit_id', 'units'],
  ['items', 'parent_id', 'items'],
  ['categories', 'parent_id', 'categories'],
  ['transaction_people', 'person_id', 'people'],
  ['transaction_tags', 'tag_id', 'tags'],
  ['receipt_people', 'person_id', 'people'],
  ['receipt_tags', 'tag_id', 'tags'],
]
const links = [
  ['transaction_people', 'transaction_id', 'transactions', 'person_id'],
  ['transaction_tags', 'transaction_id', 'transactions', 'tag_id'],
  ['receipt_people', 'receipt_id', 'receipts', 'person_id'],
  ['receipt_tags', 'receipt_id', 'receipts', 'tag_id'],
] as const

export interface Repair {
  what: string
  table: string
  id: string
}

async function repair(tx: WriteTx, beaten: Loser[], rules: Rules) {
  const done: Repair[] = []
  const clock = (await tx.getOptional<{ clock: number }>('SELECT clock FROM sync_state'))!.clock
  /** The version of what is written next: just after its causes, each a table and an id. */
  const after = async (...causes: [table: string, id: string][]) => {
    if (!rules.repairsYield) return
    for (const [i, [table, id]] of causes.entries()) {
      await tx.execute(
        `UPDATE sync_state SET clock = max(${i ? 'clock' : '0'}, 1 + coalesce((SELECT version FROM sync_rows WHERE table_name = ? AND row_id = ?), 0))`,
        [table, id],
      )
    }
  }
  const bringBack = async (what: string, table: string, id: string) => {
    await tx.execute(
      `INSERT INTO ${stored(table)} (id, data) SELECT row_id, data FROM sync_rows WHERE table_name = ? AND row_id = ? AND deleted = 1`,
      [table, id],
    )
    done.push({ what, table, id })
  }
  const remove = async (what: string, table: string, id: string) => {
    await tx.execute(`DELETE FROM ${stored(table)} WHERE id = ?`, [id])
    done.push({ what, table, id })
  }

  if (rules.wholeTransfers) {
    // Rows of a transfer older than its newest stamp, of a live row or a deleted one, are another save's.
    const rows = await tx.getAll<{ id: string }>(`
      WITH r AS (
        SELECT s.row_id, s.version, s.device, s.deleted,
          json_extract(CASE WHEN s.deleted THEN s.data ELSE t.data END, '$.transfer_id') AS transfer
        FROM sync_rows s LEFT JOIN ${stored('transactions')} t ON t.id = s.row_id
        WHERE s.table_name = 'transactions'
      )
      SELECT row_id AS id FROM r WHERE deleted = 0 AND transfer IS NOT NULL AND EXISTS (
        SELECT 1 FROM r n WHERE n.transfer = r.transfer
          AND (n.version > r.version OR (n.version = r.version AND n.device > r.device)))`)
    for (const { id } of rows) {
      const parts = await tx.getAll<{ id: string }>(
        `SELECT s.row_id AS id FROM sync_rows s LEFT JOIN ${stored('transactions')} t ON t.id = s.row_id
         WHERE s.table_name = 'transactions' AND json_extract(CASE WHEN s.deleted THEN s.data ELSE t.data END, '$.transfer_id')
           = (SELECT transfer_id FROM transactions WHERE id = ?)`,
        [id],
      )
      await after(...parts.map((part): [string, string] => ['transactions', part.id]))
      await remove('row of an older save of the transfer', 'transactions', id)
    }
  }

  for (let round = 0, before = -1; before !== done.length; round++) {
    if (round > 20) {
      throw new Error('repairs do not settle on one device')
    }
    before = done.length

    const lost = [...beaten]
    for (const [from, column, to] of references) {
      const gone = await tx.getAll<Loser>(
        `SELECT s.table_name AS "table", s.row_id AS id, s.version, s.device FROM sync_rows s
         WHERE s.table_name = ? AND s.deleted = 1 AND EXISTS (SELECT 1 FROM ${from} WHERE ${column} = s.row_id)`,
        [to],
      )
      for (const row of gone) {
        const by = await tx.getAll<{ id: string }>(`SELECT id FROM ${from} WHERE ${column} = ?`, [row.id])
        await after([to, row.id], ...by.map((b): [string, string] => [from, b.id]))
        await bringBack(`named by ${from}.${column}`, to, row.id)
        lost.push(row)
      }
    }
    if (rules.linksComeBack) {
      for (const owner of lost) {
        for (const [table, ownerColumn, ownerTable] of links) {
          if (ownerTable !== owner.table) {
            continue
          }
          const gone = await tx.getAll<{ id: string }>(
            `SELECT row_id AS id FROM sync_rows WHERE table_name = ? AND deleted = 1 AND version = ? AND device = ?
             AND json_extract(data, '$.${ownerColumn}') = ? AND EXISTS (SELECT 1 FROM ${ownerTable} WHERE id = ?)`,
            [table, owner.version, owner.device, owner.id, owner.id],
          )
          for (const { id } of gone) {
            await after([table, id], [owner.table, owner.id])
            await bringBack('link of a row that came back', table, id)
          }
        }
      }
    }
    beaten = []

    for (const { id } of await tx.getAll<{ id: string }>(
      'SELECT id FROM receipts WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE receipt_id = receipts.id)',
    )) {
      const lines = await tx.getAll<{ id: string }>(
        "SELECT row_id AS id FROM sync_rows WHERE table_name = 'transactions' AND deleted = 1 AND json_extract(data, '$.receipt_id') = ?",
        [id],
      )
      await after(['receipts', id], ...lines.map((l): [string, string] => ['transactions', l.id]))
      await remove('receipt with no lines', 'receipts', id)
    }
    for (const [table, ownerColumn, ownerTable] of links) {
      for (const { id, owner } of await tx.getAll<{ id: string; owner: string }>(
        `SELECT l.id, s.row_id AS owner FROM sync_rows s JOIN ${table} l ON l.${ownerColumn} = s.row_id WHERE s.table_name = ? AND s.deleted = 1`,
        [ownerTable],
      )) {
        await after([table, id], [ownerTable, owner])
        await remove('link of a deleted row', table, id)
      }
    }
    if (rules.singleLinks) {
      for (const [table, ownerColumn, , other] of links) {
        for (const { id, kept } of await tx.getAll<{ id: string; kept: string }>(
          `SELECT id, kept FROM (SELECT id, min(id) OVER (PARTITION BY ${ownerColumn}, ${other}) AS kept FROM ${table}) WHERE id <> kept`,
        )) {
          await after([table, id], [table, kept])
          await remove('second link to one name', table, id)
        }
      }
      // The newest link stays.
      for (const { id } of await tx.getAll<{ id: string }>(`
        SELECT id FROM (
          SELECT l.id, row_number() OVER (PARTITION BY l.transaction_id ORDER BY coalesce(s.version, 0) DESC, s.device DESC, l.id) AS n
          FROM transactions t JOIN transaction_people l ON l.transaction_id = t.id
          LEFT JOIN sync_rows s ON s.table_name = 'transaction_people' AND s.row_id = l.id
          WHERE t.category_id = 'debt') WHERE n > 1`)) {
        await after(['transaction_people', id])
        await remove('second person of a debt', 'transaction_people', id)
      }
    }
    if (rules.linesFollow) {
      // No new updated_at, so that two devices that repair at once write the same row.
      for (const row of await tx.getAll<{ id: string; receipt: string; date: string; shop_id: string | null }>(
        'SELECT t.id, r.id AS receipt, r.date, r.shop_id FROM receipts r JOIN transactions t ON t.receipt_id = r.id WHERE t.date IS NOT r.date OR t.shop_id IS NOT r.shop_id',
      )) {
        await after(['transactions', row.id], ['receipts', row.receipt])
        await tx.execute('UPDATE transactions SET date = ?, shop_id = ? WHERE id = ?', [
          row.date,
          row.shop_id,
          row.id,
        ])
        done.push({ what: 'line takes the date and shop of its receipt', table: 'transactions', id: row.id })
      }
      for (const row of await tx.getAll<{ id: string; product: string; item_id: string }>(
        'SELECT t.id, p.id AS product, p.item_id FROM transactions t JOIN products p ON p.id = t.product_id WHERE t.item_id IS NOT p.item_id',
      )) {
        await after(['transactions', row.id], ['products', row.product])
        await tx.execute('UPDATE transactions SET item_id = ? WHERE id = ?', [row.item_id, row.id])
        done.push({ what: 'line takes the item of its product', table: 'transactions', id: row.id })
      }
    }
  }
  await tx.execute('UPDATE sync_state SET clock = max(clock, ?)', [clock])
  return done
}

/** What a joining device starts from: the stored rows and what is known of their versions. */
export async function takeSnapshot(tx: WriteTx) {
  const tables: Record<string, [string, string][]> = {}
  for (const table of tracked) {
    tables[table] = (
      await tx.getAll<{ id: string; data: string }>(`SELECT id, data FROM ${stored(table)}`)
    ).map(({ id, data }) => [id, data])
  }
  const versions = (
    await tx.getAll<Record<string, unknown>>(
      'SELECT table_name, row_id, version, device, deleted, data FROM sync_rows',
    )
  ).map((row) => Object.values(row))
  return JSON.stringify({ tables, versions })
}

export async function applySnapshot(
  tx: WriteTx & { executeBatch(sql: string, rows: unknown[][]): Promise<unknown> },
  text: string,
) {
  const { tables, versions } = JSON.parse(text) as {
    tables: Record<string, unknown[][]>
    versions: unknown[][]
  }
  await quietly(tx, async () => {
    for (const table of tracked) {
      await tx.execute(`DELETE FROM ${stored(table)}`)
      await tx.executeBatch(`INSERT INTO ${stored(table)} (id, data) VALUES (?, ?)`, tables[table]!)
    }
    await tx.execute('DELETE FROM sync_rows')
    await tx.executeBatch(
      'INSERT INTO sync_rows (table_name, row_id, version, device, deleted, data, seq) VALUES (?, ?, ?, ?, ?, ?, 0)',
      versions,
    )
    await tx.execute(
      'UPDATE sync_state SET clock = max(clock, (SELECT coalesce(max(version), 0) FROM sync_rows))',
    )
  })
}
