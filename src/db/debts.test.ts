import { beforeEach, describe, expect, it, vi } from 'vitest'
import { debtBalancesQuery } from './debts'
import type { WriteTx } from './migrations'
import { mergePerson, restorePerson } from './people'
import { testDb } from './test-db'
import { addTransaction } from './transactions'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute("INSERT INTO data_settings (id, value) VALUES ('main_currency', 'TMT')")
  for (const currency of ['TMT', 'USD']) {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, 'now', 'now')",
      [currency, currency, currency],
    )
  }
  for (const [id, kind] of [
    ['debt', null],
    ['gifts', 'expense'],
  ]) {
    await tx.execute(
      "INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, 'car', 'blue', 0, 'now', 'now')",
      [id, id, kind],
    )
  }
  for (const id of ['ali', 'guests']) {
    await tx.execute(
      "INSERT INTO people (id, name, created_at, updated_at) VALUES (?, ?, 'now', 'now')",
      [id, id],
    )
  }
  await tx.execute(
    "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('usd', 'USD', 19.5, '2026-12-01', 'now', 'now')",
  )
})

const empty = { itemId: null, eventId: null, shopId: null, tagIds: [], note: '', toFinish: false }

const enter = (
  direction: 'in' | 'out',
  amount: number,
  { person = 'ali', wallet = 'TMT', original = {} } = {},
) =>
  addTransaction({
    date: '2026-12-18',
    walletId: wallet,
    amount,
    direction,
    categoryId: 'debt',
    ...empty,
    personIds: [person],
    ...original,
  })

const balances = async () => {
  const { sql, parameters } = debtBalancesQuery.compile()
  const rows = await tx.getAll<{ personId: string; currency: string; debt: number }>(sql, [
    ...parameters,
  ])
  return rows
    .map(({ personId, currency, debt }) => `${personId} ${debt} ${currency}`)
    .toSorted((a, b) => a.localeCompare(b))
}

describe('the balances of debts', () => {
  it('has none before the first debt transaction', async () => {
    expect(await balances()).toEqual([])
  })

  it('is what went out less what came back, with the name of the person', async () => {
    await enter('out', 50_000)
    await enter('in', 20_000)

    const { sql, parameters } = debtBalancesQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([
      { personId: 'ali', name: 'ali', currency: 'TMT', debt: 30_000 },
    ])
  })

  it('is below zero when the user owes', async () => {
    await enter('in', 20_000)
    expect(await balances()).toEqual(['ali -20000 TMT'])
  })

  it('crosses zero in one transaction', async () => {
    await enter('out', 30_000)
    await enter('in', 50_000)
    expect(await balances()).toEqual(['ali -20000 TMT'])
  })

  it('keeps currencies and people apart', async () => {
    await enter('out', 50_000)
    await enter('in', 10_000, { wallet: 'USD' })
    await enter('out', 700, { person: 'guests' })
    expect(await balances()).toEqual(['ali -10000 USD', 'ali 50000 TMT', 'guests 700 TMT'])
  })

  it('leaves out a balance at zero and keeps the other one of the person', async () => {
    await enter('out', 50_000)
    await enter('in', 50_000)
    await enter('out', 100, { wallet: 'USD' })
    expect(await balances()).toEqual(['ali 100 USD'])
  })

  it('counts the original amount in its currency in place of the wallet amount', async () => {
    const original = { originalAmount: 10_000, originalCurrency: 'USD' } as const
    await enter('out', 195_000, { original })
    expect(await balances()).toEqual(['ali 10000 USD'])
  })

  it('is lowered by the original amount of a repayment in another currency', async () => {
    await enter('out', 15_000, { wallet: 'USD' })
    await enter('in', 195_000, { original: { originalAmount: 10_000, originalCurrency: 'USD' } })
    expect(await balances()).toEqual(['ali 5000 USD'])
  })

  it('counts no transaction of another category with the person', async () => {
    await addTransaction({
      date: '2026-12-18',
      walletId: 'TMT',
      amount: 900,
      categoryId: 'gifts',
      ...empty,
      personIds: ['ali'],
    })
    expect(await balances()).toEqual([])
  })

  it('counts debts of an archived wallet', async () => {
    await enter('out', 900)
    await tx.execute("UPDATE wallets SET archived = 1 WHERE id = 'TMT'")
    expect(await balances()).toEqual(['ali 900 TMT'])
  })

  it('adds up when two people are merged and splits again when the merge is undone', async () => {
    await enter('out', 50_000)
    await enter('in', 20_000, { person: 'guests' })
    const before = await balances()

    const { row, moved } = await mergePerson('guests', 'ali')
    expect(await balances()).toEqual(['ali 30000 TMT'])

    await restorePerson(row, moved)
    expect(await balances()).toEqual(before)
    expect(before).toEqual(['ali 50000 TMT', 'guests -20000 TMT'])
  })
})
