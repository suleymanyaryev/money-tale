// PROTOTYPE. SEEDS=500 RULES=fixed|spec DEVICES=2|3 ORDER=1 TORN=1 SKEW=1 (see README.md)
import { expect, it, vi } from 'vitest'
import { saveRate } from '../rates'
import { setMainCurrency } from '../data-settings'
import { addPerson } from '../people'
import { addItem } from '../items'
import { addShop } from '../shops'
import { addTag } from '../tags'
import { saveWallet } from '../wallets'
import { counts, editor, randomFrom } from './random-edits'
import { Device, devices, problems, time } from './sim-device'
import { fixedRules, specRules, type Change, type Rules } from './sync-core'

vi.mock('../database', async () => (await import('./sim-device')).simDatabase())

const env = process.env
const rules: Rules = { ...(env.RULES === 'spec' ? specRules : fixedRules), ...JSON.parse(env.SET ?? '{}') }
const seeds = Number(env.SEEDS ?? 300)
const first = Number(env.FIRST ?? 1)
const torn = env.TORN === '1'
const which = env.DEVICES ? [Number(env.DEVICES)] : [2, 3]
const saves = Number(env.SAVES ?? 80)

async function run(seed: number, count: number) {
  const random = randomFrom(seed)
  const below = (n: number) => Math.floor(random() * n)
  let uuid = 0
  const shuffled = count === 2 && env.ORDER !== '1'
  vi.spyOn(crypto, 'randomUUID').mockImplementation(() => `${String(below(1e9)).padStart(9, '0')}-${++uuid}` as never)
  time.ms = Date.parse('2026-12-18T07:00:00Z')
  const all = await devices(['a', 'b', 'c'].slice(0, count), rules, env.SKEW ? [0, 3_600_000, -3_600_000] : [])
  const edit = editor(random)
  /** Every change ever sent, to work out by itself which one must have won. */
  const log: Change[] = []

  // Two devices hand batches to each other in any order, some twice. Three read one numbered list.
  const list: Change[][] = []
  const cursor = new Map(all.map((d) => [d, 0]))
  const post = async (d: Device) => {
    const changes = await d.send()
    if (!changes.length) return false
    log.push(...changes)
    if (torn) for (const c of changes) list.push([c])
    else list.push(changes)
    return true
  }
  const waiting = new Map<Device, Set<number>>(all.map((d) => [d, new Set()]))
  const sync = () => { for (let i = cursor.get(all[0]!)!; i < list.length; i++) for (const d of all) waiting.get(d)!.add(i); for (const d of all) cursor.set(d, list.length) }
  const pos = new Map(all.map((d) => [d, 0]))

  await all[0]!.run(() => setMainCurrency('TMT' as never))
  await all[0]!.run(() => saveRate({ currency: 'USD' as never, rate: 19.5, startDate: '2020-01-01' }))
  for (const n of ['one', 'two', 'three']) {
    await all[0]!.run(() => saveWallet({ name: n, currency: (n === 'three' ? 'USD' : 'TMT') as never, openingBalance: 0 }))
    for (const add of [addTag, addShop, addPerson, addItem]) await all[0]!.run(() => add(`${n} ${add.name}`))
  }
  await post(all[0]!)
  for (const d of all.slice(1)) for (const b of list) await d.receive(b)
  for (const d of all) { pos.set(d, list.length); cursor.set(d, list.length) }

  for (let n = 0; n < saves; n++) {
    time.ms += chanceOf(random, 0.2) ? 0 : 1 + below(60_000)
    const d = all[below(count)]!
    await edit(d)
    if (chanceOf(random, 0.25)) await post(all[below(count)]!)
    if (chanceOf(random, 0.25)) {
      const to = all[below(count)]!
      if (shuffled) {
        sync()
        const open = [...waiting.get(to)!]
        if (list.length) {
          const i = open.length && chanceOf(random, 0.7) ? open[below(open.length)]! : below(list.length)
          waiting.get(to)!.delete(i)
          await to.receive(list[i]!)
        }
      } else {
        const from = chanceOf(random, 0.2) ? below(pos.get(to)! + 1) : pos.get(to)!
        const until = from + below(list.length - from + 1)
        for (let i = from; i < until; i++) await to.receive(list[i]!)
        pos.set(to, Math.max(pos.get(to)!, until))
      }
    }
  }
  // Until nobody has anything new. Repairs are changes too, so this also asks whether they settle.
  let rounds = 0
  for (let more = true; more; rounds++) {
    if (rounds > 12) return { rounds, error: 'does not settle', bad: [] as string[], repairs: [] as string[] }
    more = false
    for (const d of all) more = (await post(d)) || more
    for (const d of all) {
      if (shuffled) {
        sync()
        const open = [...waiting.get(d)!].sort(() => random() - 0.5)
        // What a delivery repairs has to be sent too, so a round that only delivers is not the last.
        more ||= open.length > 0
        for (const i of open) await d.receive(list[i]!)
        waiting.get(d)!.clear()
      } else {
        more ||= pos.get(d)! < list.length
        for (let i = pos.get(d)!; i < list.length; i++) await d.receive(list[i]!)
        pos.set(d, list.length)
      }
    }
  }
  const dumps = all.map((d) => JSON.stringify(d.dump()))
  let error = dumps.every((x) => x === dumps[0]) ? '' : 'devices differ'
  // The winner of each row, worked out from the log alone.
  const winners = new Map<string, Change>()
  const stamps = new Map<string, string>()
  for (const c of log) {
    const key = `${c.table}/${c.id}`
    const stamp = `${key}/${c.version}/${c.device}`
    const body = `${c.deleted}${c.data}`
    if (stamps.has(stamp) && stamps.get(stamp) !== body) error ||= `one version, two contents: ${stamp}`
    stamps.set(stamp, body)
    const w = winners.get(key)
    if (!w || c.version > w.version || (c.version === w.version && c.device > w.device)) winners.set(key, c)
  }
  const state = all[0]!.dump()
  if (env.DEBUG) {
    for (const t of all[0]!.rows<{ id: string }>(`SELECT id FROM transactions t WHERE category_id = 'debt' AND (SELECT count(*) FROM transaction_people WHERE transaction_id = t.id) <> 1`)) {
      console.log('DEBT', t.id, log.filter((c) => c.id === t.id || (c.table === 'transaction_people' && c.data.includes(t.id))).map((c) => `${c.version} ${c.device} ${c.table} ${c.id} ${c.deleted ? 'DEL' : ''} ${c.table === 'transactions' ? '' : c.data}`).join('\n'))
    }
  }
  for (const c of winners.values()) {
    const is = state[c.table]![c.id]
    if (c.deleted ? is !== undefined : is !== c.data) error ||= `not the newest change: ${c.table}/${c.id}`
  }
  return { rounds, error, bad: problems(all[0]!), repairs: all.flatMap((d) => d.repairs) }
}
const chanceOf = (random: () => number, p: number) => random() < p

for (const count of which) {
  it(`${count} devices`, { timeout: 600_000 }, async () => {
    const unequal: string[] = []
    const invalid: Record<string, number[]> = {}
    const repairs: Record<string, number> = {}
    let invalidSeeds = 0
    const rounds: Record<number, number> = {}
    for (let seed = first; seed < first + seeds; seed++) {
      const r = await run(seed, count).catch((error: Error & { action?: string }) => ({ rounds: -1, error: `threw in ${error.action}: ${error.message} ${env.STACK ? error.stack : ''}`, bad: [] as string[], repairs: [] as string[] }))
      rounds[r.rounds] = (rounds[r.rounds] ?? 0) + 1
      if (r.bad.some((x) => !x.startsWith('two lines'))) invalidSeeds++
      if (r.error) unequal.push(`seed ${seed}: ${r.error}`)
      for (const b of new Set(r.bad.map((x) => x.replace(/ \(\d+\)$/, '')))) (invalid[b] ??= []).push(seed)
      for (const x of r.repairs) repairs[x] = (repairs[x] ?? 0) + 1
    }
    console.log(JSON.stringify({ rules: env.RULES ?? 'fixed', set: env.SET, torn, skew: Boolean(env.SKEW), devices: count, inOrder: count === 3 || env.ORDER === '1', seeds, savesPerSeed: saves, unequal: unequal.length, firstUnequal: unequal.slice(0, 6), invalidSeedsNotCountingLinePlaces: invalidSeeds, invalid: Object.fromEntries(Object.entries(invalid).map(([k, v]) => [k, `${v.length} seeds, e.g. ${v.slice(0, 3).join(' ')}`])), rounds, repairs, counts }, null, 1))
    expect(unequal).toEqual([])
    if (env.RULES !== 'spec' && !torn && !env.SET) expect(Object.keys(invalid).filter((k) => !k.startsWith('two lines'))).toEqual([])
  })
}
