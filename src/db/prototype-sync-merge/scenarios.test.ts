// PROTOTYPE. Each case of the conflict table in GitHub issue #38, and the ones found on the way,
// run with the spec's rules and with the fixed ones. Prints what all devices end with.
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { saveCategory } from '../categories'
import { setMainCurrency } from '../data-settings'
import { addItem, saveItem } from '../items'
import { deleteCategory } from '../categories'
import { deleteMany, restoreMany } from '../many-transactions'
import { runMigrations, migrations } from '../migrations'
import { addPerson } from '../people'
import { saveRate } from '../rates'
import { addReceiptLine, changeReceiptHeader, continueReceipt, startReceipt } from '../receipts'
import { addShop, deleteShop } from '../shops'
import { addTag, deleteTag } from '../tags'
import { addTransaction, changeTransaction } from '../transactions'
import { addTransfer, changeTransfer } from '../transfers'
import { deleteWallet, saveWallet } from '../wallets'
import { Device, devices, problems, time } from './sim-device'
import { apply, fixedRules, quietly, specRules, tracked, type Change } from './sync-core'

vi.mock('../database', async () => (await import('./sim-device')).simDatabase())

const table: Record<string, string>[] = []
let all: Device[]
let a: Device, b: Device, c: Device
let cash: string, home: string, usd: string, food: string
let log: Change[][]
let read: Map<Device, number>
let most = 0

const later = (ms = 60_000) => (time.ms += ms)
const on = async <T>(d: Device, work: () => Promise<T>) => { later(); return d.run(work) }

async function post(d: Device) {
  const changes = await d.send()
  if (changes.length) log.push(changes)
  return changes.length
}
async function pull(d: Device) {
  for (let i = read.get(d)!; i < log.length; i++) await d.receive(log[i]!)
  read.set(d, log.length)
}
/** All post, then all read, until nothing is new. Throws when it never ends. */
async function settle() {
  for (let round = 1; round < 15; round++) {
    let n = 0
    for (const d of all) n += await post(d)
    for (const d of all) await pull(d)
    if (!n) return
    most = Math.max(most, round)
  }
  throw new Error('does not settle')
}
const draft = (more = {}) => ({ date: '2026-12-01', walletId: cash, amount: 100, categoryId: food, itemId: null, personIds: [], eventId: null, shopId: null, tagIds: [], note: 'first', toFinish: false, ...more })

const count = (d: Device, sql: string) => Object.values(d.rows<Record<string, number>>(sql)[0]!)[0]
const show = (sql: string) => JSON.stringify(all[0]!.rows(sql))

for (const [rulesName, rules] of [['spec', specRules], ['fixed', fixedRules]] as const) {
  const scenario = (name: string, work: () => Promise<string>, skews: number[] = []) =>
    it(`${rulesName}: ${name}`, async () => {
      time.ms = Date.parse('2026-12-18T07:00:00Z')
      all = await devices(['a', 'b', 'c'], rules, skews)
      ;[a, b, c] = all as [Device, Device, Device]
      log = []
      read = new Map(all.map((d) => [d, 0]))
      await on(a, () => setMainCurrency('TMT' as never))
      await on(a, () => saveRate({ currency: 'USD' as never, rate: 19.5, startDate: '2020-01-01' }))
      const wallet = (n: string, currency: string) => on(a, () => saveWallet({ name: n, currency: currency as never, openingBalance: 0 }))
      cash = await wallet('Cash', 'TMT'); home = await wallet('Home', 'TMT'); usd = await wallet('Dollars', 'USD')
      food = a.rows<{ id: string }>("SELECT id FROM categories WHERE kind = 'expense' ORDER BY name LIMIT 1")[0]!.id
      await settle()
      for (const d of all) d.repairs = []
      let result: string
      most = 0
      try { result = await work(); await settle() } catch (error) { result = `THREW ${(error as Error).message}` }
      const equal = new Set(all.map((d) => JSON.stringify(tracked.map((t) => d.rows(`SELECT * FROM ${t} ORDER BY id`))))).size === 1
      table.push({ scenario: name, rules: rulesName, equal: String(equal), rounds: String(most), repairs: all.map((d) => d.repairs.length).join('/'), problems: problems(a).join('; ') || 'none', result })
      if (!equal) {
        const dumps = all.map((d) => d.dump())
        for (const t of Object.keys(dumps[0]!)) for (const id of Object.keys(dumps[0]![t]!)) if (dumps.some((d) => d[t]![id] !== dumps[0]![t]![id])) console.log('DIFF', t, id, dumps.map((d) => d[t]![id]).join('\n'))
      }
      expect(equal).toBe(true)
    })

  scenario('same row edited on both: the later edit wins whole', async () => {
    const t = await on(a, () => addTransaction(draft())); await settle()
    await on(a, () => changeTransaction(t.id, { amount: 200 }))
    await on(b, () => changeTransaction(t.id, { note: 'from b' }))
    await settle(); return show('SELECT amount, note FROM transactions')
  })
  scenario('edited, then deleted on the other', async () => {
    const t = await on(a, () => addTransaction(draft())); await settle()
    await on(a, () => changeTransaction(t.id, { amount: 200 }))
    await on(b, () => deleteMany([t.id]))
    await settle(); return show('SELECT count(*) AS rows FROM transactions')
  })
  scenario('deleted, then edited on the other, with a tag and a person', async () => {
    const tag = await on(a, () => addTag('gift')); const person = await on(a, () => addPerson('Ali'))
    const t = await on(a, () => addTransaction(draft({ tagIds: [tag.id], personIds: [person.id] }))); await settle()
    await on(a, () => deleteMany([t.id]))
    await on(b, () => changeTransaction(t.id, { amount: 200 }))
    await settle(); return show('SELECT amount, (SELECT count(*) FROM transaction_tags) AS tags, (SELECT count(*) FROM transaction_people) AS people FROM transactions')
  })
  scenario('deleted and undone on one, edited before that on the other', async () => {
    const t = await on(a, () => addTransaction(draft())); await settle()
    await on(b, () => changeTransaction(t.id, { amount: 200 }))
    const gone = await on(a, () => deleteMany([t.id])); await post(a); await on(a, () => restoreMany(gone))
    await settle(); return show('SELECT amount FROM transactions')
  })
  scenario('different tags added on both', async () => {
    const x = await on(a, () => addTag('x')); const y = await on(a, () => addTag('y'))
    const t = await on(a, () => addTransaction(draft())); await settle()
    await on(a, () => changeTransaction(t.id, { tagIds: [x.id] })); await on(b, () => changeTransaction(t.id, { tagIds: [y.id] }))
    await settle(); return show('SELECT count(*) AS tags FROM transaction_tags')
  })
  scenario('the same tag added on both', async () => {
    const x = await on(a, () => addTag('x')); const t = await on(a, () => addTransaction(draft())); await settle()
    for (const d of [a, b]) await on(d, () => changeTransaction(t.id, { tagIds: [x.id] }))
    await settle(); return show('SELECT count(*) AS links FROM transaction_tags')
  })
  scenario('the person of a debt changed on both', async () => {
    const [p, q, r] = [await on(a, () => addPerson('P')), await on(a, () => addPerson('Q')), await on(a, () => addPerson('R'))]
    const t = await on(a, () => addTransaction({ ...draft({ categoryId: 'debt', personIds: [p.id] }), direction: 'out' })); await settle()
    await on(a, () => changeTransaction(t.id, { personIds: [q.id] })); await on(b, () => changeTransaction(t.id, { personIds: [r.id] }))
    await settle(); return show('SELECT p.name FROM transaction_people l JOIN people p ON p.id = l.person_id')
  })
  scenario('category, wallet, shop and tag deleted on one, used on the other', async () => {
    const cat = await on(a, () => saveCategory({ name: 'Zoo', kind: 'expense', parentId: null, icon: 'apple', color: 'green' } as never)) as unknown
    const catId = a.rows<{ id: string }>("SELECT id FROM categories WHERE name = 'Zoo'")[0]!.id; void cat
    const shop = await on(a, () => addShop('S')); const tag = await on(a, () => addTag('T')); const w = await on(a, () => saveWallet({ name: 'Old', currency: 'TMT' as never, openingBalance: 0 })); await settle()
    await on(b, () => addTransaction(draft({ categoryId: catId, walletId: w, shopId: shop.id, tagIds: [tag.id] })))
    await on(a, () => deleteCategory(catId)); await on(a, () => deleteShop(shop.id)); await on(a, () => deleteTag(tag.id)); await on(a, () => deleteWallet(w))
    await settle(); return show(`SELECT (SELECT count(*) FROM categories WHERE id='${catId}') AS category, (SELECT count(*) FROM wallets WHERE id='${w}') AS wallet, (SELECT count(*) FROM shops) AS shop, (SELECT count(*) FROM tags) AS tag`)
  })
  scenario('a receipt of two lines, each deleted on another device', async () => {
    await on(a, () => startReceipt({ date: '2026-12-01', walletId: cash, shopId: null, eventId: null, personIds: [], tagIds: [], note: '', printedTotal: null }))
    const l1 = await on(a, () => addReceiptLine(draft())); const l2 = await on(a, () => addReceiptLine(draft())); await settle()
    await on(a, () => deleteMany([l1.id])); await on(b, () => deleteMany([l2.id]))
    await settle(); return show('SELECT (SELECT count(*) FROM receipts) AS receipts, (SELECT count(*) FROM transactions) AS lines')
  })
  scenario('receipt date changed on one, a line added on the other', async () => {
    const tag = await on(a, () => addTag('x'))
    await on(a, () => startReceipt({ date: '2026-12-01', walletId: cash, shopId: null, eventId: null, personIds: [], tagIds: [tag.id], note: '', printedTotal: null }))
    await on(a, () => addReceiptLine(draft())); const id = a.rows<{ id: string }>('SELECT id FROM receipts')[0]!.id; await settle()
    await on(a, () => changeReceiptHeader({ date: '2026-12-09' }))
    await on(b, () => continueReceipt(id)); await on(b, () => addReceiptLine(draft()))
    await settle(); return show('SELECT t.date, t.position, r.date AS receipt FROM transactions t JOIN receipts r ON r.id = t.receipt_id ORDER BY t.created_at')
  })
  scenario('a line added to one receipt on both: two lines in one place', async () => {
    await on(a, () => startReceipt({ date: '2026-12-01', walletId: cash, shopId: null, eventId: null, personIds: [], tagIds: [], note: '', printedTotal: null }))
    await on(a, () => addReceiptLine(draft())); const id = a.rows<{ id: string }>('SELECT id FROM receipts')[0]!.id; await settle()
    await on(b, () => continueReceipt(id)); for (const d of [a, b]) await on(d, () => addReceiptLine(draft()))
    await settle(); return show('SELECT position FROM transactions ORDER BY position')
  })
  scenario('exchange: amount out changed on one, amount in on the other', async () => {
    const t = await on(a, () => addTransfer({ date: '2026-12-01', fromWalletId: cash, toWalletId: usd, amountOut: 1950, amountIn: 100, tagIds: [], note: '' })); await settle()
    await on(a, () => changeTransfer(t.out.transfer_id!, { amountOut: 3900 })); await on(b, () => changeTransfer(t.out.transfer_id!, { amountIn: 50 }))
    await settle(); return show('SELECT amount FROM transactions ORDER BY amount') + ' (a wrote -3900/100, b -1950/50)'
  })
  scenario('transfer: from wallet changed on one, to wallet on the other, to the same one', async () => {
    const third = await on(a, () => saveWallet({ name: 'Third', currency: 'TMT' as never, openingBalance: 0 }))
    const t = await on(a, () => addTransfer({ date: '2026-12-01', fromWalletId: cash, toWalletId: home, amountOut: 10, tagIds: [], note: '' })); await settle()
    await on(a, () => changeTransfer(t.out.transfer_id!, { fromWalletId: third })); await on(b, () => changeTransfer(t.out.transfer_id!, { toWalletId: third }))
    await settle(); return show('SELECT w.name, amount FROM transactions t JOIN wallets w ON w.id = t.wallet_id ORDER BY amount')
  })
  scenario('transfer deleted on one, then one half edited on the other', async () => {
    const t = await on(a, () => addTransfer({ date: '2026-12-01', fromWalletId: cash, toWalletId: usd, amountOut: 1950, amountIn: 100, tagIds: [], note: '' })); await settle()
    await on(a, () => deleteMany([t.out.id])); await on(b, () => changeTransfer(t.out.transfer_id!, { amountIn: 50 }))
    await settle(); return show('SELECT amount FROM transactions ORDER BY amount')
  })
  scenario('fee added on one, then the from wallet changed on the other', async () => {
    const t = await on(a, () => addTransfer({ date: '2026-12-01', fromWalletId: cash, toWalletId: usd, amountOut: 1950, amountIn: 100, tagIds: [], note: '' })); await settle()
    await on(a, () => changeTransfer(t.out.transfer_id!, { fee: 7 })); await on(b, () => changeTransfer(t.out.transfer_id!, { fromWalletId: home }))
    await settle(); return show('SELECT w.name, amount FROM transactions t JOIN wallets w ON w.id = t.wallet_id ORDER BY amount')
  })
  scenario('REPAIRS: three devices all see a deleted shop in use', async () => {
    const shop = await on(a, () => addShop('S')); await settle()
    await on(b, () => addTransaction(draft({ shopId: shop.id }))); await on(a, () => deleteShop(shop.id)); await on(c, () => changeTransaction(c.rows<{ id: string }>('SELECT id FROM transactions LIMIT 1')[0]?.id ?? '', {})).catch(() => {})
    await settle(); return show('SELECT count(*) AS shops FROM shops')
  })
  scenario('REPAIRS: a repair meets an edit made since on a device that was away', async () => {
    const shop = await on(a, () => addShop('S')); await settle()
    await on(b, () => addTransaction(draft({ shopId: shop.id }))); await on(a, () => deleteShop(shop.id))
    await on(c, () => import('../shops').then((m) => m.saveShop({ id: shop.id, name: 'Renamed on c' })))
    later(); await post(a); await post(b); await pull(a); await pull(b)
    await settle(); return show('SELECT name FROM shops')
  })
  scenario('INPUT: one clock a year ahead, edits made apart', async () => {
    const t = await on(a, () => addTransaction(draft())); await settle()
    await on(b, () => changeTransaction(t.id, { note: 'b, clock a year ahead' })); await on(a, () => changeTransaction(t.id, { note: 'a, made later' }))
    await settle(); const apart = show('SELECT note FROM transactions')
    await on(a, () => changeTransaction(t.id, { note: 'a, after it has seen b' })); await settle()
    return `${apart} then ${show('SELECT note FROM transactions')}`
  }, [0, 365 * 86_400_000, 0])
  scenario('INPUT: the same new tag name on two devices', async () => {
    for (const d of [a, b]) await on(d, () => addTag('home'))
    await settle(); return show('SELECT count(*) AS tags FROM tags')
  })
  scenario('INPUT: the same rate date on two devices', async () => {
    await on(a, () => saveRate({ currency: 'USD' as never, rate: 20, startDate: '2026-12-01' })); await on(b, () => saveRate({ currency: 'USD' as never, rate: 21, startDate: '2026-12-01' }))
    await settle(); return show("SELECT rate FROM rates WHERE start_date = '2026-12-01' ORDER BY rate")
  })
  scenario('INPUT: two items put under each other', async () => {
    const x = await on(a, () => addItem('x')); const y = await on(a, () => addItem('y')); await settle()
    await on(a, () => saveItem({ id: x.id, name: 'x', parentId: y.id })); await on(b, () => saveItem({ id: y.id, name: 'y', parentId: x.id }))
    await settle(); return show('SELECT i.name, p.name AS under FROM items i LEFT JOIN items p ON p.id = i.parent_id ORDER BY 1')
  })
  scenario('INPUT: wallet currency changed on one, a transaction added on the other', async () => {
    await on(b, () => addTransaction(draft({ walletId: home }))); await on(a, () => saveWallet({ id: home, name: 'Home', currency: 'USD' as never, openingBalance: 0 }))
    await settle(); return show(`SELECT w.currency, t.amount, t.rate FROM transactions t JOIN wallets w ON w.id = t.wallet_id`)
  })
  scenario('ORDER: a line applied before its receipt, in any order of rows', async () => {
    await on(a, () => startReceipt({ date: '2026-12-01', walletId: cash, shopId: null, eventId: null, personIds: [], tagIds: [], note: '', printedTotal: null }))
    await on(a, () => addReceiptLine(draft())); await post(a); log[log.length - 1]!.reverse()
    await settle(); return show('SELECT (SELECT count(*) FROM receipts) AS receipts, (SELECT count(*) FROM transactions) AS lines')
  })
  scenario('QUIET: nothing applied or migrated is recorded, a rollback leaves the flag off', async () => {
    await on(a, () => addTransaction(draft())); await post(a); await pull(b)
    const sentBack = await post(b)
    const seq = count(b, 'SELECT seq FROM sync_state')
    await b.transaction((tx) => quietly(tx, () => runMigrations(tx, [...migrations, { version: 99, up: async (m) => { await m.execute("UPDATE transactions SET note = 'migrated'") } }])))
    const migrated = Number(count(b, 'SELECT seq FROM sync_state')) - Number(seq)
    await b.transaction(async (tx) => { await quietly(tx, () => Promise.reject(new Error('fails'))) }).catch(() => {})
    const flag = count(b, 'SELECT quiet FROM sync_state')
    await b.transaction((tx) => apply(tx, [{ table: 'no_such_table', id: 'x', version: 9e15, device: 'z', deleted: 0, data: '{}' }], rules)).catch(() => {})
    const flag2 = count(b, 'SELECT quiet FROM sync_state')
    const before = Number(count(b, 'SELECT seq FROM sync_state'))
    await on(b, () => addTag('after')); const recorded = Number(count(b, 'SELECT seq FROM sync_state')) - before
    await b.transaction((tx) => quietly(tx, () => tx.execute("UPDATE transactions SET note = 'first'")))
    return `sent back ${sentBack}, recorded by the migration ${migrated}, flag after two failures ${flag}/${flag2}, next save recorded ${recorded}`
  })
}
beforeEach(() => { let n = 0; vi.spyOn(crypto, 'randomUUID').mockImplementation(() => `id-${String(++n).padStart(3, '0')}` as never) })
afterAll(() => {
  for (const r of table.toSorted((x, y) => x.scenario!.localeCompare(y.scenario!) || y.rules!.localeCompare(x.rules!))) console.log(`${r.scenario}\n  ${r.rules}: equal ${r.equal}, rounds ${r.rounds}, repairs ${r.repairs}, problems: ${r.problems}\n  ${r.result}`)
})
