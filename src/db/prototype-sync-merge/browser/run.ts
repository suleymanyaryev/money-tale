// PROTOTYPE: bun src/db/prototype-sync-merge/browser/run.ts [chromium|webkit]
import { start } from './server'

const name = (process.argv[2] ?? 'chromium') as 'chromium' | 'webkit'
const { browser, page, open, stop } = await start(name)
console.log(name, 'version' in browser ? browser.version() : (await page.evaluate(() => navigator.userAgent)).match(/Version\/\S+/)?.[0])
const out = (what: string, value: unknown) => console.log(`${what}: ${JSON.stringify(value)}`)
const F = 'one.db'
const edit = async (p: typeof page, tag: string) => p.evaluate(async ([F, tag]) => {
  const seq = await window.proto.seq(F!)
  await window.proto.run(F!, 'INSERT INTO tags (id, name) VALUES (?, ?)', [tag, 'new'])
  const inserted = await window.proto.since(F!, seq); const s2 = await window.proto.seq(F!)
  await window.proto.run(F!, 'UPDATE tags SET name = ? WHERE id = ?', ['changed', tag])
  const updated = await window.proto.since(F!, s2); const s3 = await window.proto.seq(F!)
  await window.proto.run(F!, 'UPDATE tags SET name = ? WHERE id = ?', ['changed', tag])
  const same = await window.proto.since(F!, s3)
  await window.proto.run(F!, 'DELETE FROM tags WHERE id = ?', [tag])
  const removed = await window.proto.since(F!, s3)
  return { inserted: inserted.length, updated: updated.length, writtenUnchanged: same.length, deleted: removed.filter((r) => r.deleted).length }
}, [F, tag])
const triggers = (p: typeof page) => p.evaluate(async (F) => (await window.proto.all(F, "SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'sync_%'")).length, F)

await page.evaluate((F) => window.proto.start(F, 'a'), F)
out('migrations before install recorded', await page.evaluate((F) => window.proto.seq(F), F))
out('triggers', await triggers(page)); out('every event', await edit(page, 't1'))
// Every tracked table, so that none is missed.
out('tables whose insert, update and delete are all recorded', await page.evaluate(async (F) => {
  let ok = 0
  for (const t of window.proto.tracked) {
    const columns = Object.keys((await window.proto.all(F, `SELECT * FROM ${t} LIMIT 1`))[0] ?? {}).length
    void columns
    const col = (await window.proto.all(F, `SELECT name FROM pragma_table_info('${t}') WHERE name <> 'id' AND type = 'TEXT' LIMIT 1`))[0]?.name ?? (await window.proto.all(F, `SELECT name FROM pragma_table_info('${t}') WHERE name <> 'id' LIMIT 1`))[0]!.name
    const seen: number[] = []
    for (const sql of [`INSERT INTO ${t} (id, ${col}) VALUES ('probe', '1')`, `UPDATE ${t} SET ${col} = '2' WHERE id = 'probe'`, `DELETE FROM ${t} WHERE id = 'probe'`]) {
      const s = await window.proto.seq(F); await window.proto.run(F, sql); seen.push((await window.proto.since(F, s)).filter((r) => r.table_name === t).length)
    }
    if (seen.every((n) => n === 1)) ok++
  }
  return `${ok} of ${window.proto.tracked.length}`
}, F))
out('untracked tables record', await page.evaluate(async (F) => { const s = await window.proto.seq(F); await window.proto.run(F, "INSERT INTO settings (id, value) VALUES ('s', '1')"); return (await window.proto.since(F, s)).length }, F))

const sql = () => page.evaluate(async (F) => JSON.stringify(await window.proto.all(F, "SELECT name, rootpage, sql FROM sqlite_master WHERE name LIKE 'sync_%' OR name = 'ps_data_local__local_tags' OR name = 'tags' OR tbl_name = 'tags' ORDER BY name")), F)
const before = JSON.parse(await sql()) as { name: string; rootpage: number; sql: string }[]
await page.evaluate((F) => window.proto.db(F).close(), F)
await page.reload(); await page.waitForFunction(() => 'proto' in window)
await page.evaluate((F) => window.proto.open(F).then(() => undefined), F)
out('after a reload', { triggers: await triggers(page), ...(await edit(page, 't2')) })

await page.evaluate((F) => window.proto.db(F).close(), F)
await page.reload(); await page.waitForFunction(() => 'proto' in window)
await page.evaluate((F) => window.proto.open(F, true).then(() => undefined), F)
out('after a column and a table were added', { triggers: await triggers(page), ...(await edit(page, 't3')) })
const after = JSON.parse(await sql()) as typeof before
out('objects that changed with the schema', after.filter((x) => JSON.stringify(x) !== JSON.stringify(before.find((y) => y.name === x.name))).map((x) => x.name))
out('the new column is in the recorded row', await page.evaluate(async (F) => { await window.proto.run(F, "INSERT INTO tags (id, name, colour) VALUES ('t4', 'n', 'red')"); return (await window.proto.all(F, "SELECT data FROM ps_data_local__local_tags WHERE id = 't4'"))[0] }, F))
out('the new table is recorded without a new install', await page.evaluate(async (F) => { const s = await window.proto.seq(F); await window.proto.run(F, "INSERT INTO goals (id, name) VALUES ('g', 'x')"); return (await window.proto.since(F, s)).length }, F))
out('updateSchema while open keeps the triggers', await page.evaluate(async (F) => { const db = window.proto.db(F); await db.updateSchema(db.schema as never); return (await window.proto.all(F, "SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'sync_%' AND type = 'trigger'"))[0] }, F))
out('number spelling in the stored JSON after an insert and an update', await page.evaluate(async (F) => {
  const r: unknown[] = []
  for (const s of ["INSERT INTO rates (id, currency, rate, start_date) VALUES ('r', 'USD', ?, 'd')", "UPDATE rates SET rate = ? WHERE id = 'r'"]) { await window.proto.run(F, s, [20]); r.push((await window.proto.all(F, "SELECT data FROM ps_data_local__local_rates WHERE id = 'r'"))[0]!.data) }
  return r
}, F))
out('quiet after a rollback', await page.evaluate((F) => window.proto.quietRollback(F), F))

// Two tabs of one browser on one database.
const tab = await open()
await tab.evaluate((F) => window.proto.open(F, true).then(() => undefined), F)
const s = await page.evaluate((F) => window.proto.seq(F), F)
const held = page.evaluate((F) => window.proto.holdQuiet(F, 1500), F)
await new Promise((r) => setTimeout(r, 400))
const waited = await tab.evaluate(async (F) => { const t = performance.now(); await window.proto.run(F, "INSERT INTO tags (id, name) VALUES ('other-tab', 'x')"); return Math.round(performance.now() - t) }, F)
await held
out('second tab writes during a quiet merge', { waitedMs: waited, recorded: await page.evaluate(async ([F, s]) => (await window.proto.since(F as string, s as number)).map((r) => (r as unknown as { row_id: string }).row_id), [F, s] as const) })
await tab.close()

for (let i = 0; i < 3; i++) {
  out(`snapshot of 20,000 transactions, run ${i + 1}`, await page.evaluate(async (i) => {
    await window.proto.start(`src${i}.db`, 'a'); await window.proto.start(`dst${i}.db`, 'b'); await window.proto.fill(`src${i}.db`)
    return window.proto.time(`src${i}.db`, `dst${i}.db`)
  }, i))
}
await stop()
process.exit(0)
