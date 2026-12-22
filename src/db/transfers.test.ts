import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { saveRate } from './rates'
import { testDb } from './test-db'
import { addToReceipt, startReceipt } from './receipts'
import {
  addTransaction,
  changeTransaction,
  deleteTransaction,
  transactionsOfMonthQuery,
  type TransactionDraft,
} from './transactions'
import { addTransfer, deleteTransfer, restoreTransfer, transferIdOf } from './transfers'
import { archiveWallet, saveWallet, walletsQuery } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function insertWallet(id: string, currency: string, archived = 0) {
  await tx.execute(
    'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 100000, 0, ?, ?, ?)',
    [id, id, currency, archived, 'now', 'now'],
  )
}

async function insertCategory(id: string, kind: string | null) {
  await tx.execute(
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, 0, ?, ?)',
    [id, id, kind, 'repeat', 'slate', 'now', 'now'],
  )
}

async function insertTag(id: string) {
  await tx.execute('INSERT INTO tags (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    id,
    'now',
    'now',
  ])
}

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  await insertWallet('cash', 'TMT')
  await insertWallet('home', 'TMT')
  await insertWallet('dollars', 'USD')
  await insertWallet('old', 'TMT', 1)
  await insertCategory('transfer', null)
  await insertCategory('commission', 'expense')
  await insertCategory('taxi', 'expense')
  await insertTag('home-ag')
  await insertTag('gift')
})

const draft = (extra = {}) => ({
  date: '2026-12-18',
  fromWalletId: 'cash',
  toWalletId: 'home',
  amountOut: 52_000,
  tagIds: [] as string[],
  note: '',
  ...extra,
})

const allRows = () =>
  tx.getAll<Record<string, unknown>>('SELECT * FROM transactions ORDER BY created_at')

const tagsOf = async (transactionId: string) => {
  const links = await tx.getAll<{ tag_id: string }>(
    'SELECT tag_id FROM transaction_tags WHERE transaction_id = ? ORDER BY tag_id',
    [transactionId],
  )
  return links.map((link) => link.tag_id)
}

const balances = async () => {
  const { sql, parameters } = walletsQuery.compile()
  const wallets = await tx.getAll<{ id: string; balance: number }>(sql, [...parameters])
  return Object.fromEntries(wallets.map(({ id, balance }) => [id, balance]))
}

const month = async (walletId?: string) => {
  const { sql, parameters } = transactionsOfMonthQuery('2026-12', walletId).compile()
  return tx.getAll<object>(sql, [...(parameters as string[])])
}

describe('adding a transfer', () => {
  it('writes a half out of the one wallet and an equal half into the other, linked', async () => {
    await addTransfer(draft({ note: 'savings' }))

    const [out, into, ...others] = await allRows()
    expect(others).toEqual([])
    const shared = {
      date: '2026-12-18',
      category_id: 'transfer',
      note: 'savings',
      rate: 1,
      to_finish: 0,
      transfer_id: expect.any(String) as string,
      item_id: null,
      product_id: null,
      event_id: null,
      shop_id: null,
      receipt_id: null,
      position: null,
      price_before_discount: null,
      quantity: null,
      unit_id: null,
      size_quantity: null,
      size_unit_id: null,
      period_start: null,
      period_end: null,
      original_amount: null,
      original_currency: null,
    }
    expect(out).toMatchObject({ ...shared, wallet_id: 'cash', amount: -52_000 })
    expect(into).toMatchObject({ ...shared, wallet_id: 'home', amount: 52_000 })
    expect(into!.transfer_id).toBe(out!.transfer_id)
    expect(String(into!.created_at) > String(out!.created_at)).toBe(true)
  })

  it('returns the two halves it wrote', async () => {
    const { out, into } = await addTransfer(draft())
    expect(await allRows()).toEqual([out, into])
  })

  it('gives every transfer an id of its own, and an ordinary transaction none', async () => {
    const first = await addTransfer(draft())
    const second = await addTransfer(draft())
    const taxi = await addTransaction({
      date: '2026-12-18',
      walletId: 'cash',
      amount: 500,
      categoryId: 'taxi',
      itemId: null,
      personIds: [],
      eventId: null,
      shopId: null,
      tagIds: [],
      note: '',
      toFinish: false,
    })

    expect(first.out.transfer_id).not.toBe(second.out.transfer_id)
    expect(taxi.transfer_id).toBeNull()
  })

  it('takes an amount in that equals the amount out', async () => {
    const { into } = await addTransfer(draft({ amountIn: 52_000 }))
    expect(into.amount).toBe(52_000)
  })

  it('puts the same tags on both halves, each once', async () => {
    const { out, into } = await addTransfer(draft({ tagIds: ['home-ag', 'gift', 'gift'] }))

    expect(await tagsOf(out.id)).toEqual(['gift', 'home-ag'])
    expect(await tagsOf(into.id)).toEqual(['gift', 'home-ag'])
  })

  it('copies the rate valid on the date between two wallets of another currency', async () => {
    await insertWallet('dollars-2', 'USD')
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('r', 'USD', 19.5, '2026-12-01', 'now', 'now')",
    )

    const { out, into } = await addTransfer(
      draft({ fromWalletId: 'dollars', toWalletId: 'dollars-2' }),
    )
    expect([out.rate, into.rate]).toEqual([19.5, 19.5])
  })

  it('moves each balance by the amount and leaves the total of all wallets as it was', async () => {
    await addTransfer(draft())
    expect(await balances()).toEqual({
      cash: 48_000,
      home: 152_000,
      dollars: 100_000,
      old: 100_000,
    })
  })

  it.each(['cash', 'home'])('locks the currency of %s', async (id) => {
    await addTransfer(draft())
    await expect(
      saveWallet({ id, name: id, currency: 'USD', openingBalance: 100_000 }),
    ).rejects.toThrow('The currency cannot change, because the wallet has transactions.')
  })

  it.each([
    ['the same wallet twice', { toWalletId: 'cash' }, 'two different wallets'],
    ['a missing date', { date: '' }, 'date'],
    ['no from wallet', { fromWalletId: '' }, 'wallet'],
    ['no to wallet', { toWalletId: '' }, 'wallet'],
    ['a zero amount', { amountOut: 0 }, 'amount'],
    ['an archived from wallet', { fromWalletId: 'old' }, '“old” is archived'],
    ['an archived to wallet', { toWalletId: 'old' }, '“old” is archived'],
    ['a wallet that is gone', { toWalletId: 'gone' }, 'The wallet'],
    ['an exchange with no amount in', { toWalletId: 'dollars' }, 'the amount that arrived'],
    ['an exchange with a zero amount in', { toWalletId: 'dollars', amountIn: 0 }, 'that arrived'],
    ['unequal amounts in one currency', { amountIn: 51_900 }, 'must be equal'],
    ['a tag that is gone', { tagIds: ['gone'] }, 'The tag'],
  ])('refuses %s and writes nothing', async (_name, extra, words) => {
    const failure = addTransfer(draft(extra))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(words)
    expect(await allRows()).toEqual([])
  })
})

describe('adding an exchange', () => {
  const exchange = {
    fromWalletId: 'dollars',
    toWalletId: 'cash',
    amountOut: 10_000,
    amountIn: 195_000,
  }
  beforeEach(async () => {
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('r', 'USD', 19.2, '2026-12-01', 'now', 'now')",
    )
  })

  it('stores each amount in its own wallet with one transfer id and the rates of the list', async () => {
    const { out, into } = await addTransfer(draft(exchange))

    expect(await allRows()).toEqual([out, into])
    expect(out).toMatchObject({ wallet_id: 'dollars', amount: -10_000, rate: 19.2 })
    expect(into).toMatchObject({ wallet_id: 'cash', amount: 195_000, rate: 1 })
    expect(into.transfer_id).toBe(out.transfer_id)
  })

  it('moves each wallet’s balance by its own amount', async () => {
    await addTransfer(draft(exchange))
    expect(await balances()).toMatchObject({ dollars: 90_000, cash: 295_000 })
  })

  it('gives each half of the month its own amount and the other one', async () => {
    await addTransfer(draft(exchange))
    expect(await month('dollars')).toMatchObject([
      { amount: -10_000, otherWalletId: 'cash', otherAmount: 195_000 },
    ])
    expect(await month('cash')).toMatchObject([
      { amount: 195_000, otherWalletId: 'dollars', otherAmount: -10_000 },
    ])
  })

  it('stays as it is when its rate becomes the one of the list for its date', async () => {
    await addTransfer(draft(exchange))
    const before = await allRows()

    await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-12-18' })

    expect(await allRows()).toEqual(before)
  })

  it('has its fee as a third row, in the currency of the from wallet', async () => {
    const { out, into, fee } = await addTransfer(draft({ ...exchange, fee: 500 }))

    expect(await allRows()).toEqual([out, into, fee])
    expect([out.amount, into.amount]).toEqual([-10_000, 195_000])
    expect(fee).toMatchObject({
      wallet_id: 'dollars',
      category_id: 'commission',
      amount: -500,
      rate: 19.2,
      transfer_id: out.transfer_id,
    })
    expect(into.transfer_id).toBe(out.transfer_id)
    expect(await balances()).toMatchObject({ dollars: 89_500, cash: 295_000 })
  })
})

describe('a fee on a transfer', () => {
  it('is a third row, an expense in Commission on the from wallet', async () => {
    const added = await addTransfer(draft({ fee: 500, tagIds: ['gift'], note: 'savings' }))

    const [out, into, fee, ...others] = await allRows()
    expect(others).toEqual([])
    expect(added).toEqual({ out, into, fee })
    expect([out!.amount, into!.amount]).toEqual([-52_000, 52_000])
    expect(fee).toMatchObject({
      date: '2026-12-18',
      wallet_id: 'cash',
      amount: -500,
      rate: 1,
      category_id: 'commission',
      note: '',
      to_finish: 0,
      transfer_id: out!.transfer_id,
    })
    expect(await tagsOf(String(fee!.id))).toEqual([])
    // The rows are read by time, so different times are rising ones.
    const times = [out, into, fee].map((row) => String(row!.created_at))
    expect(new Set(times).size).toBe(3)
  })

  it('leaves the from wallet lower by the amount and the fee', async () => {
    await addTransfer(draft({ fee: 500 }))
    expect(await balances()).toMatchObject({ cash: 47_500, home: 152_000 })
  })

  it('takes the rate valid on the date for the from wallet', async () => {
    await insertWallet('dollars-2', 'USD')
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('r', 'USD', 19.5, '2026-12-01', 'now', 'now')",
    )
    const { fee } = await addTransfer(
      draft({ fromWalletId: 'dollars', toWalletId: 'dollars-2', fee: 500 }),
    )
    expect(fee?.rate).toBe(19.5)
  })

  it.each([0, -500])('of %d is refused and writes nothing', async (fee) => {
    await expect(addTransfer(draft({ fee }))).rejects.toThrow('A fee must be above zero')
    expect(await allRows()).toEqual([])
  })

  it('is in the month’s list of the from wallet and not in that of the to wallet', async () => {
    await addTransfer(draft({ fee: 500 }))
    const feeRow = { amount: -500, categoryId: 'commission', otherWalletId: null }

    expect(await month('cash')).toMatchObject([{ amount: -52_000, otherWalletId: 'home' }, feeRow])
    expect(await month('home')).toMatchObject([{ amount: 52_000, otherWalletId: 'cash' }])
  })
})

const everything = async () => ({
  rows: await allRows(),
  tags: await tx.getAll('SELECT * FROM transaction_tags ORDER BY id'),
})
const addTaxi = () =>
  addTransaction({
    date: '2026-12-18',
    walletId: 'cash',
    amount: 500,
    categoryId: 'taxi',
    itemId: null,
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: ['gift'],
    note: '',
    toFinish: false,
  })
const addWithFee = (extra = {}) =>
  addTransfer(draft({ fee: 500, tagIds: ['gift', 'home-ag'], note: 'savings', ...extra }))

describe('deleting a transfer', () => {
  it('removes both halves, the fee and the tag links, and nothing else', async () => {
    await addTaxi()
    await addTransfer(draft({ tagIds: ['gift'] }))
    const before = await everything()
    const balancesBefore = await balances()

    const { out } = await addWithFee()
    await deleteTransfer(out.transfer_id!)

    expect(await everything()).toEqual(before)
    expect(await balances()).toEqual(balancesBefore)
  })

  it('of an exchange is undone to the same rows and links, with their rates and times', async () => {
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES ('r', 'USD', 19.5, '2026-12-01', 'now', 'now')",
    )
    const { out } = await addWithFee({
      fromWalletId: 'dollars',
      toWalletId: 'cash',
      amountOut: 10_000,
      amountIn: 195_000,
    })
    const before = await everything()
    const balancesBefore = await balances()
    expect(before.rows).toMatchObject([{ amount: -10_000 }, { amount: 195_000 }, { amount: -500 }])
    expect(before.tags).toHaveLength(4)

    const deleted = await deleteTransfer(out.transfer_id!)
    await tx.execute("UPDATE rates SET rate = 20 WHERE id = 'r'")
    await restoreTransfer(deleted)

    expect(await everything()).toEqual(before)
    expect(await balances()).toEqual(balancesBefore)
  })

  it('is refused when the transfer has gone', async () => {
    const { out } = await addWithFee()
    await deleteTransfer(out.transfer_id!)
    await expect(deleteTransfer(out.transfer_id!)).rejects.toThrow('The transfer no longer exists.')
  })

  it.each([
    ['the from wallet has gone', "DELETE FROM wallets WHERE id = 'cash'", 'The wallet no longer'],
    ['the to wallet has gone', "DELETE FROM wallets WHERE id = 'home'", 'The wallet no longer'],
    ['a tag has gone', "DELETE FROM tags WHERE id = 'gift'", 'The tag no longer exists'],
  ])('is not undone when %s', async (_name, change, words) => {
    const { out } = await addWithFee()
    const deleted = await deleteTransfer(out.transfer_id!)
    await tx.execute(change)

    const failure = restoreTransfer(deleted)
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(words)
    expect(await everything()).toEqual({ rows: [], tags: [] })
  })

  it.each(['cash', 'home'])('is not undone when the wallet %s is archived since', async (id) => {
    const { out } = await addWithFee()
    const deleted = await deleteTransfer(out.transfer_id!)
    await saveWallet({ id, name: id, currency: 'TMT', openingBalance: 0 })
    await archiveWallet(id)

    await expect(restoreTransfer(deleted)).rejects.toThrow(`“${id}” is archived`)
    expect(await everything()).toEqual({ rows: [], tags: [] })
  })

  it('starts from the id of any of its rows', async () => {
    const { out, into, fee } = await addWithFee()
    const { id } = await addTaxi()

    for (const row of [out, into, fee!]) {
      expect(await transferIdOf(row.id)).toBe(out.transfer_id)
    }
    expect(await transferIdOf(id)).toBeUndefined()
    expect(await transferIdOf('gone')).toBeUndefined()
  })
})

describe.each(['out', 'into', 'fee'] as const)(
  'the ordinary functions, given the %s row',
  (part) => {
    async function idOf() {
      const added = await addTransfer(draft({ fee: 500 }))
      return added[part]!.id
    }

    it('do not delete it alone', async () => {
      const id = await idOf()
      const failure = deleteTransaction(id)
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow('A part of a transfer cannot be deleted alone.')
      expect(await allRows()).toHaveLength(3)
    })

    it('do not change any field of it', async () => {
      const changes: Required<TransactionDraft> = {
        date: '2026-12-19',
        walletId: 'cash',
        amount: 700,
        categoryId: 'taxi',
        itemId: 'potato',
        productId: 'chips',
        personIds: ['son'],
        eventId: 'ramadan',
        shopId: 'bereket',
        tagIds: ['gift'],
        note: 'changed',
        toFinish: true,
        priceBeforeDiscount: 90_000,
        originalAmount: 100,
        originalCurrency: 'USD',
        refund: true,
        rate: 2,
        quantity: 1000,
        unitId: 'kg',
        unitFilled: true,
        sizeQuantity: 1000,
        sizeUnitId: 'kg',
        periodStart: '2026-10',
        periodEnd: '2026-10',
      }
      const id = await idOf()
      const before = await allRows()
      for (const [field, value] of Object.entries(changes)) {
        const failure = changeTransaction(id, { [field]: value })
        await expect(failure, field).rejects.toThrow(IntegrityError)
        await expect(failure, field).rejects.toThrow(
          'A transfer has only a date, wallets, amounts, tags, a note and a fee.',
        )
      }
      expect(await allRows()).toEqual(before)
    })

    it('do not put it on the open receipt', async () => {
      const id = await idOf()
      const before = await allRows()
      await startReceipt({
        date: '2026-12-18',
        walletId: 'cash',
        shopId: null,
        eventId: null,
        personIds: [],
        tagIds: [],
        note: '',
        printedTotal: null,
      })

      const failure = addToReceipt(id)
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow('A receipt holds only what was bought')
      expect(await allRows()).toEqual(before)
      expect(await tx.getAll('SELECT * FROM receipts')).toEqual([])
    })
  },
)

describe('the month’s transactions', () => {
  it('carry the wallet and amount of the other half, also in the list of one wallet', async () => {
    const { out } = await addTransfer(draft())
    const half = { transferId: out.transfer_id }
    const outHalf = { ...half, amount: -52_000, otherWalletId: 'home', otherAmount: 52_000 }
    const inHalf = { ...half, amount: 52_000, otherWalletId: 'cash', otherAmount: -52_000 }

    expect(await month()).toMatchObject([outHalf, inHalf])
    expect(await month('cash')).toMatchObject([outHalf])
    expect(await month('home')).toMatchObject([inHalf])
  })

  it('carry neither for an ordinary transaction', async () => {
    await addTransaction({
      date: '2026-12-18',
      walletId: 'cash',
      amount: 500,
      categoryId: 'taxi',
      itemId: null,
      personIds: [],
      eventId: null,
      shopId: null,
      tagIds: [],
      note: '',
      toFinish: false,
    })
    expect(await month()).toMatchObject([
      { transferId: null, otherWalletId: null, otherAmount: null },
    ])
  })
})
