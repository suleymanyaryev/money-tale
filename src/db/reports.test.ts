import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Filter } from './find'
import type { WriteTx } from './migrations'
import { firstTransactionQuery, reportRowsQuery, walletBalancesQuery } from './reports'
import { testDb } from './test-db'
import { addTransaction, type TransactionDraft } from './transactions'
import { addTransfer } from './transfers'
import { countWallet } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function insert(table: string, row: Record<string, string | number | null>) {
  const names = Object.keys(row)
  await tx.execute(
    `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
    Object.values(row),
  )
}

beforeEach(async () => {
  tx = testDb()
  await insert('data_settings', { id: 'main_currency', value: 'TMT' })
  await insert('rates', { id: 'r1', currency: 'USD', rate: 19.5, start_date: '2026-01-01' })
  for (const [id, currency] of [
    ['cash', 'TMT'],
    ['card', 'TMT'],
    ['dollars', 'USD'],
  ] as const) {
    await insert('wallets', { id, name: id, currency, opening_balance: 0, archived: 0 })
  }
  for (const [id, kind] of [
    ['taxi', 'expense'],
    ['salary', 'income'],
    ['commission', 'expense'],
    ['transfer', null],
    ['debt', null],
    ['correction', null],
  ] as const) {
    await insert('categories', {
      id,
      name: id,
      kind,
      parent_id: null,
      archived: 0,
      icon: 'car',
      color: 'red',
    })
  }
  await insert('people', { id: 'ali', name: 'Ali' })
})

const add = (extra: Partial<TransactionDraft> = {}) =>
  addTransaction({
    date: '2026-12-18',
    walletId: 'cash',
    amount: 1500,
    categoryId: 'taxi',
    itemId: null,
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: [],
    note: '',
    toFinish: false,
    ...extra,
  })

const readDecember = (...filters: Filter[]) => read('2026-12-01', '2026-12-31', filters)

async function read(first: string, last: string, filters: Filter[]) {
  const { sql, parameters } = reportRowsQuery(first, last, filters).compile()
  return tx.getAll<{ id: string; amount: number; date: string; categoryId: string | null }>(sql, [
    ...parameters,
  ])
}

it('gives each transaction with its date, its own rate and its category', async () => {
  await add({ date: '2026-12-01', walletId: 'dollars' })
  await add({ date: '2026-12-02', categoryId: 'salary', amount: 9000 })
  await add({ date: '2026-12-03', categoryId: null, amount: 40 })
  const rows = await readDecember()
  const noParent = { parentId: null, parentName: null, parentIcon: null }
  expect(rows.toSorted((a, b) => a.date.localeCompare(b.date))).toMatchObject([
    {
      ...noParent,
      date: '2026-12-01',
      amount: -1500,
      rate: 19.5,
      categoryId: 'taxi',
      kind: 'expense',
      name: 'taxi',
      icon: 'car',
      color: 'red',
    },
    {
      ...noParent,
      date: '2026-12-02',
      amount: 9000,
      rate: 1,
      categoryId: 'salary',
      kind: 'income',
      name: 'salary',
      icon: 'car',
      color: 'red',
    },
    {
      ...noParent,
      date: '2026-12-03',
      amount: -40,
      rate: 1,
      categoryId: null,
      kind: null,
      name: null,
      icon: null,
      color: null,
    },
  ])
})

it('gives what a list shows of a transaction: its note, wallet, item and shop', async () => {
  await insert('items', { id: 'vegetables', name: 'Vegetables', parent_id: null })
  await insert('items', { id: 'potato', name: 'Potato', parent_id: 'vegetables' })
  await insert('shops', { id: 'bazaar', name: 'Bazaar' })
  const { id } = await add({
    walletId: 'dollars',
    itemId: 'potato',
    shopId: 'bazaar',
    note: 'for soup',
  })
  await add({ date: '2026-12-17', itemId: 'vegetables' })
  expect(await readDecember()).toMatchObject([
    {
      id,
      walletId: 'dollars',
      currency: 'USD',
      note: 'for soup',
      itemId: 'potato',
      itemName: 'Potato',
      parentItemId: 'vegetables',
      parentItemName: 'Vegetables',
      shopId: 'bazaar',
      shopName: 'Bazaar',
    },
    {
      note: '',
      itemId: 'vegetables',
      itemName: 'Vegetables',
      parentItemId: null,
      parentItemName: null,
      shopId: null,
      shopName: null,
    },
  ])
})

it('gives the newest day first, and the latest entered first in a day', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 12) })
  const ids: string[] = []
  for (const date of ['2026-12-02', '2026-12-18', '2026-12-18', '2026-12-05']) {
    const { id } = await add({ date })
    ids.push(id)
    vi.advanceTimersByTime(1000)
  }
  vi.useRealTimers()
  const rows = await readDecember()
  expect(rows.map((row) => row.id)).toEqual([ids[2]!, ids[1]!, ids[3]!, ids[0]!])
})

it('gives a child category with its parent, in the colour of the parent', async () => {
  await insert('categories', {
    id: 'food',
    name: 'Food',
    kind: 'expense',
    parent_id: null,
    archived: 0,
    icon: 'utensils',
    color: 'green',
  })
  await insert('categories', {
    id: 'cafe',
    name: 'Cafe',
    kind: 'expense',
    parent_id: 'food',
    archived: 0,
    icon: 'coffee',
    color: null,
  })
  await add({ categoryId: 'cafe' })
  expect(await readDecember()).toMatchObject([
    {
      categoryId: 'cafe',
      kind: 'expense',
      name: 'Cafe',
      icon: 'coffee',
      color: 'green',
      parentId: 'food',
      parentName: 'Food',
      parentIcon: 'utensils',
    },
  ])
})

it('has the first and the last day of the span, and none beside it', async () => {
  for (const date of ['2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01']) {
    await add({ date })
  }
  const rows = await readDecember()
  expect(new Set(rows.map(({ date }) => date))).toEqual(new Set(['2026-12-01', '2026-12-31']))
})

it('leaves out transfers, exchanges and debt transactions, and has their fees', async () => {
  const transfer = { date: '2026-12-18', fromWalletId: 'cash', tagIds: [], note: '' }
  await addTransfer({ ...transfer, toWalletId: 'card', amountOut: 5000, fee: 25 })
  await addTransfer({
    ...transfer,
    toWalletId: 'dollars',
    amountOut: 19_500,
    amountIn: 1000,
    fee: 30,
  })
  await add({ categoryId: 'debt', direction: 'out', amount: 500, personIds: ['ali'] })
  const rows = await readDecember()
  expect(rows.map(({ categoryId }) => categoryId)).toEqual(['commission', 'commission'])
  expect(rows.map(({ amount }) => amount).toSorted((a, b) => b - a)).toEqual([-25, -30])
})

it('has the corrections, told by their category', async () => {
  await countWallet({ walletId: 'cash', counted: -700, date: '2026-12-18' })
  expect(await readDecember()).toMatchObject([
    { categoryId: 'correction', amount: -700, kind: null },
  ])
})

/** Two transactions that differ in all that a filter asks for, and one with none of it. */
async function addThree() {
  await insert('categories', { id: 'food', name: 'Food', kind: 'expense', parent_id: null })
  await insert('categories', { id: 'cafe', name: 'Cafe', kind: 'expense', parent_id: 'food' })
  await insert('items', { id: 'meat', name: 'Meat', parent_id: null })
  await insert('items', { id: 'beef', name: 'Beef', parent_id: 'meat' })
  await insert('people', { id: 'wife', name: 'Wife' })
  for (const id of ['gift', 'home-ag']) {
    await insert('tags', { id, name: id })
  }
  await insert('events', { id: 'wedding', name: 'Wedding' })
  await insert('shops', { id: 'bazaar', name: 'Bazaar' })
  await add({
    amount: 5000,
    categoryId: 'cafe',
    itemId: 'beef',
    personIds: ['wife', 'ali'],
    tagIds: ['gift', 'home-ag'],
    eventId: 'wedding',
    shopId: 'bazaar',
    note: 'at the door',
    toFinish: true,
    periodStart: '2026-10',
    periodEnd: '2026-10',
  })
  await add({ amount: 700, itemId: 'meat', walletId: 'card' })
  await add({ amount: 40 })
}

describe('narrowed by filters', () => {
  const amounts = async (...filters: Filter[]) => {
    const rows = await readDecember(...filters)
    return rows.map(({ amount }) => amount).toSorted((a, b) => a - b)
  }

  it.each<[Filter[], number[]]>([
    [[], [-5000, -700, -40]],
    [[{ field: 'text', value: 'door' }], [-5000]],
    [[{ field: 'category', value: 'food' }], [-5000]],
    [[{ field: 'item', value: 'meat' }], [-5000, -700]],
    [[{ field: 'person', value: 'wife' }], [-5000]],
    [[{ field: 'tag', value: 'gift' }], [-5000]],
    [[{ field: 'event', value: 'wedding' }], [-5000]],
    [[{ field: 'shop', value: 'bazaar' }], [-5000]],
    [[{ field: 'wallet', value: 'card' }], [-700]],
    [[{ field: 'min', value: '7' }], [-5000, -700]],
    [[{ field: 'max', value: '7' }], [-700, -40]],
    [[{ field: 'period', value: '2026-10' }], [-5000]],
    [[{ field: 'finish', value: 'yes' }], [-5000]],
  ])('by %j has %j', async (filters, expected) => {
    await addThree()
    expect(await amounts(...filters)).toEqual(expected)
  })

  it('has a transaction once, however many of the tags and people it has', async () => {
    await addThree()
    expect(
      await amounts(
        { field: 'tag', value: 'gift' },
        { field: 'tag', value: 'home-ag' },
        { field: 'person', value: 'wife' },
        { field: 'person', value: 'ali' },
      ),
    ).toEqual([-5000])
  })

  it('keeps to the days of the span', async () => {
    await add({ date: '2026-11-30', note: 'door' })
    await add({ amount: 40, note: 'door' })
    expect(await amounts({ field: 'text', value: 'door' })).toEqual([-40])
  })

  it('has every year in the span of all time', async () => {
    await add({ date: '2019-02-01', note: 'door' })
    await add({ date: '2027-05-01', amount: 40, note: 'door' })
    await add({ amount: 9, note: 'window' })
    const allTime = ['0000-01-01', '9999-12-31'] as const
    expect(await read(...allTime, [{ field: 'text', value: 'door' }])).toHaveLength(2)
    expect(await read(...allTime, [])).toHaveLength(3)
  })

  it('still leaves out transfers and debt transactions with one wallet, and has the fee', async () => {
    await addTransfer({
      date: '2026-12-18',
      fromWalletId: 'cash',
      toWalletId: 'card',
      amountOut: 5000,
      fee: 25,
      tagIds: [],
      note: '',
    })
    await add({ categoryId: 'debt', direction: 'out', amount: 500, personIds: ['ali'] })
    expect(await amounts({ field: 'wallet', value: 'cash' })).toEqual([-25])
    expect(await amounts({ field: 'wallet', value: 'card' })).toEqual([])
  })
})

it('knows the date of the first transaction, also when no report counts it', async () => {
  const { sql, parameters } = firstTransactionQuery.compile()
  const read = () => tx.getAll(sql, [...parameters])
  expect(await read()).toEqual([])
  await add({ date: '2026-11-05' })
  await add({ date: '2026-10-20', categoryId: 'debt', direction: 'out', personIds: ['ali'] })
  await add({ date: '2026-12-01' })
  expect(await read()).toEqual([{ date: '2026-10-20' }])
})

async function readBalances() {
  const { sql, parameters } = walletBalancesQuery.compile()
  return tx.getAll<{ walletId: string; month: string | null; balance: number }>(sql, [
    ...parameters,
  ])
}

async function balancesOf(id: string) {
  const rows = await readBalances()
  return rows
    .filter(({ walletId }) => walletId === id)
    .map(({ month, balance }) => [month, balance])
}

describe('the balances at the ends of the months', () => {
  it('have the opening balance and every transaction up to the end of each month', async () => {
    await tx.execute("UPDATE wallets SET opening_balance = 1000 WHERE id = 'cash'")
    await add({ date: '2026-12-31', amount: 1 })
    await add({ date: '2026-10-05', amount: 300 })
    await add({ date: '2026-10-31', amount: 40 })
    await add({ date: '2026-12-01', categoryId: 'salary', amount: 900 })
    expect(await balancesOf('cash')).toEqual([
      ['2026-10', 660],
      ['2026-12', 1559],
    ])
  })

  it('have transfers, fees, debt transactions and corrections', async () => {
    const transfer = { fromWalletId: 'cash', toWalletId: 'dollars', tagIds: [], note: '' }
    await addTransfer({
      ...transfer,
      date: '2026-11-18',
      amountOut: 19_500,
      amountIn: 1000,
      fee: 30,
    })
    await add({ categoryId: 'debt', direction: 'out', amount: 500, personIds: ['ali'] })
    expect(await balancesOf('cash')).toEqual([
      ['2026-11', -19_530],
      ['2026-12', -20_030],
    ])
    expect(await balancesOf('dollars')).toEqual([['2026-11', 1000]])
    await countWallet({ walletId: 'dollars', counted: 900, date: '2026-12-18' })
    expect(await balancesOf('dollars')).toEqual([
      ['2026-11', 1000],
      ['2026-12', 900],
    ])
  })

  it('have an archived wallet, and one with no transactions', async () => {
    await add({ date: '2026-10-05', walletId: 'card', amount: 300 })
    await tx.execute("UPDATE wallets SET archived = 1 WHERE id = 'card'")
    await tx.execute("UPDATE wallets SET opening_balance = 70 WHERE id = 'dollars'")
    expect(await balancesOf('card')).toEqual([['2026-10', -300]])
    const rows = await readBalances()
    expect(rows.filter(({ walletId }) => walletId === 'dollars')).toEqual([
      { walletId: 'dollars', currency: 'USD', openingBalance: 70, month: null, balance: 70 },
    ])
  })
})
