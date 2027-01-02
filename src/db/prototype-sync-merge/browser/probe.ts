// PROTOTYPE: prints what PowerSync creates for two tables. bun probe.ts
import { start } from './server'
const { page, stop } = await start('chromium')
console.log(await page.evaluate(async () => {
  const db = await window.proto.open('probe.db')
  const rows = await db.getAll<Record<string, string>>("SELECT type, name, sql FROM sqlite_master WHERE tbl_name LIKE '%transaction_tags%' OR name LIKE '%transactions__transfer%' OR sql LIKE '%ps_data_local__local_transaction_tags%'")
  const all = await db.getAll<Record<string, string>>("SELECT type, name FROM sqlite_master WHERE name NOT LIKE '%local_%' ORDER BY 1,2")
  return rows.map(r => r.type + ' ' + r.name + '\n' + r.sql).join('\n\n') + '\n' + all.map(r=>r.type+':'+r.name).join(' ')
}))
await stop()
