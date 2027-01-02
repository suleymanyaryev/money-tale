// PROTOTYPE: bun src/db/prototype-sync-merge/browser/slowest.ts
import { start } from './server'
const { page, stop } = await start('chromium')
const rows = await page.evaluate(async () => {
  await window.proto.start('slow.db', 'a'); await window.proto.fill('slow.db')
  return (window.proto as unknown as { slowest(f: string): Promise<[number, string][]> }).slowest('slow.db')
})
for (const [ms, sql] of rows) console.log(ms, sql)
await stop()
process.exit(0)
