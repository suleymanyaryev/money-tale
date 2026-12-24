import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import {
  addTransaction,
  changeTransaction,
  deleteTransaction,
  lastCategoryOfItemsQuery,
  lastCategoryOfProductsQuery,
  lastUnitOfItemsQuery,
  purchasesQuery,
  restoreTransaction,
  transactionsByIdsQuery,
  transactionsExistQuery,
  transactionsOfMonthQuery,
} from './transactions'
import { walletsQuery } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

const seed = {
  tmtWallet: 'wallet-tmt',
  usdWallet: 'wallet-usd',
  expense: 'category-expense',
  income: 'category-income',
}

async function insertWallet(id: string, currency: string, archived = 0) {
  await tx.execute(
    'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, ?, ?, ?)',
    [id, id, currency, archived, 'now', 'now'],
  )
}

async function insertCategory(id: string, kind: string | null, archived = 0) {
  await tx.execute(
    'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)',
    [id, id, kind, 'car', 'blue', archived, 'now', 'now'],
  )
}

async function insertItem(id: string) {
  await tx.execute(
    'INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES (?, ?, NULL, ?, ?)',
    [id, id, 'now', 'now'],
  )
}

async function insertUsdRate(rate: number, startDate: string) {
  await tx.execute(
    'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [`USD-${startDate}`, 'USD', rate, startDate, 'now', 'now'],
  )
}

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  await insertWallet(seed.tmtWallet, 'TMT')
  await insertWallet(seed.usdWallet, 'USD')
  await insertCategory(seed.expense, 'expense')
  await insertCategory(seed.income, 'income')
})

async function insertPerson(id: string) {
  await tx.execute('INSERT INTO people (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    id,
    'now',
    'now',
  ])
}

async function insertEvent() {
  await tx.execute(
    'INSERT INTO events (id, name, start_date, end_date, created_at, updated_at) VALUES (?, ?, NULL, NULL, ?, ?)',
    ['ramadan', 'ramadan', 'now', 'now'],
  )
}

async function insertShop() {
  await tx.execute('INSERT INTO shops (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    'ak-gaya',
    'ak-gaya',
    'now',
    'now',
  ])
}

async function insertTag(id: string) {
  await tx.execute('INSERT INTO tags (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    id,
    id,
    'now',
    'now',
  ])
}

const draft = (extra = {}) => ({
  date: '2026-12-18',
  walletId: seed.tmtWallet,
  amount: 1500,
  categoryId: seed.expense as string | null,
  itemId: null as string | null,
  personIds: [] as string[],
  eventId: null as string | null,
  shopId: null as string | null,
  tagIds: [] as string[],
  note: '',
  toFinish: false,
  priceBeforeDiscount: null as number | null,
  ...extra,
})

const stored = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM transactions WHERE id = ?', [id])

const links = (transactionId: string) =>
  tx.getAll<{ id: string; person_id: string }>(
    'SELECT id, person_id FROM transaction_people WHERE transaction_id = ?',
    [transactionId],
  )
const byName = (a: string, b: string) => a.localeCompare(b)
const peopleOf = async (transactionId: string) => {
  const rows = await links(transactionId)
  return rows.map((link) => link.person_id).toSorted(byName)
}

const tagLinks = (transactionId: string) =>
  tx.getAll<{ id: string; tag_id: string }>(
    'SELECT id, tag_id FROM transaction_tags WHERE transaction_id = ?',
    [transactionId],
  )
const tagsOf = async (transactionId: string) => {
  const rows = await tagLinks(transactionId)
  return rows.map((link) => link.tag_id).toSorted(byName)
}

describe('adding a transaction', () => {
  it('stores an expense as minus and an income as plus', async () => {
    const out = await addTransaction(draft())
    const incoming = await addTransaction(draft({ categoryId: seed.income }))

    expect(await stored(out.id)).toMatchObject({ amount: -1500, category_id: seed.expense })
    expect(await stored(incoming.id)).toMatchObject({ amount: 1500, category_id: seed.income })
  })

  it('counts a line with no category as money out and marks it to finish', async () => {
    const row = await addTransaction(draft({ categoryId: null }))

    expect(await stored(row.id)).toMatchObject({ amount: -1500, category_id: null, to_finish: 1 })
  })

  it('keeps the date, wallet, note, the times and an id', async () => {
    const row = await addTransaction(draft({ note: 'for school', toFinish: true }))

    expect(await stored(row.id)).toMatchObject({
      id: row.id,
      date: '2026-12-18',
      wallet_id: seed.tmtWallet,
      note: 'for school',
      to_finish: 1,
      item_id: null,
    })
    expect(row.created_at).toBe(row.updated_at)
  })

  it('uses rate 1 for a wallet in the main currency', async () => {
    const row = await addTransaction(draft())
    expect(await stored(row.id)).toMatchObject({ rate: 1 })
  })

  it('copies the rate valid on the date for another currency', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')

    const row = await addTransaction(draft({ walletId: seed.usdWallet }))
    expect(await stored(row.id)).toMatchObject({ rate: 19.5 })
  })

  it('leaves the transaction as it was when the rate changes later', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    const row = await addTransaction(draft({ walletId: seed.usdWallet }))

    await tx.execute('UPDATE rates SET rate = 25 WHERE currency = ?', ['USD'])
    expect(await stored(row.id)).toMatchObject({ rate: 19.5 })
  })

  it('refuses a wallet whose currency has no rate on the date, naming it', async () => {
    await insertUsdRate(19.5, '2026-12-20')

    await expect(addTransaction(draft({ walletId: seed.usdWallet }))).rejects.toThrow(
      'No USD rate on 18 Dec',
    )
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each([
    ['a missing date', { date: '' }, 'date'],
    ['a missing wallet', { walletId: '' }, 'wallet'],
    ['no amount', { amount: 0 }, 'amount'],
  ])('refuses %s', async (_name, extra, word) => {
    const failure = addTransaction(draft(extra))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(word)
  })

  it('refuses a wallet that is gone or archived', async () => {
    await insertWallet('wallet-old', 'TMT', 1)

    await expect(addTransaction(draft({ walletId: 'nowhere' }))).rejects.toThrow(IntegrityError)
    await expect(addTransaction(draft({ walletId: 'wallet-old' }))).rejects.toThrow('archived')
  })

  it('keeps the item', async () => {
    await insertItem('potato')

    const row = await addTransaction(draft({ itemId: 'potato' }))
    expect(await stored(row.id)).toMatchObject({ item_id: 'potato' })
  })

  it('refuses an item that is gone', async () => {
    const failure = addTransaction(draft({ itemId: 'nowhere' }))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The item no longer exists')
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it('refuses a category that is gone or archived', async () => {
    await insertCategory('category-old', 'expense', 1)

    await expect(addTransaction(draft({ categoryId: 'nowhere' }))).rejects.toThrow(IntegrityError)
    await expect(addTransaction(draft({ categoryId: 'category-old' }))).rejects.toThrow('archived')
  })
})

const compiled = (query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

describe('a transaction in a built-in category', () => {
  beforeEach(async () => {
    await insertCategory('transfer', null)
    await insertCategory('commission', 'expense')
    await insertCategory('debt', null)
    await insertCategory('correction', null)
  })

  it('may be in Commission, as money out', async () => {
    const row = await addTransaction(draft({ categoryId: 'commission' }))
    expect(await stored(row.id)).toMatchObject({ amount: -1500, category_id: 'commission' })
  })

  it.each([
    ['transfer', 'Transfer is only for a transfer between two wallets.'],
    ['correction', 'Correction is only made by counting a wallet.'],
  ])('is refused in %s, when it is added and when it is changed', async (categoryId, reason) => {
    const row = await addTransaction(draft())
    const add = addTransaction(draft({ categoryId }))
    await expect(add).rejects.toThrow(IntegrityError)
    await expect(add).rejects.toThrow(reason)
    await expect(changeTransaction(row.id, { categoryId })).rejects.toThrow(reason)

    expect(await tx.getAll('SELECT id, category_id FROM transactions')).toEqual([
      { id: row.id, category_id: seed.expense },
    ])
  })
})

const debt = (extra = {}) =>
  draft({ categoryId: 'debt', direction: 'out', personIds: ['ali'], ...extra })

describe('a debt transaction', () => {
  beforeEach(async () => {
    await insertCategory('debt', null)
    await insertPerson('ali')
    await insertPerson('wife')
    await insertUsdRate(19.5, '2026-12-01')
  })

  const balanceOfWallet = async () => {
    const rows = await compiled(walletsQuery)
    return rows.find(({ id }) => id === seed.tmtWallet)!.balance
  }

  it('takes its sign from the direction and changes the balance of its wallet', async () => {
    const lent = await addTransaction(debt({ amount: 50_000 }))
    expect(await stored(lent.id)).toMatchObject({
      amount: -50_000,
      category_id: 'debt',
      to_finish: 0,
    })
    expect(await peopleOf(lent.id)).toEqual(['ali'])
    expect(await balanceOfWallet()).toBe(-50_000)

    const back = await addTransaction(debt({ amount: 20_000, direction: 'in' }))
    expect(await stored(back.id)).toMatchObject({ amount: 20_000 })
    expect(await balanceOfWallet()).toBe(-30_000)
  })

  it('gives its original amount the same sign', async () => {
    const original = { originalAmount: 10_000, originalCurrency: 'USD' }
    const out = await addTransaction(debt(original))
    const back = await addTransaction(debt({ ...original, direction: 'in' }))

    expect(await stored(out.id)).toMatchObject({ original_amount: -10_000 })
    expect(await stored(back.id)).toMatchObject({ original_amount: 10_000 })
  })

  it.each([
    ['no person', { personIds: [] }, 'exactly one person'],
    ['two people', { personIds: ['ali', 'wife'] }, 'exactly one person'],
    ['an item', { itemId: 'potato' }, 'no item'],
    ['a product', { productId: 'persil' }, 'no product'],
    ['a quantity', { quantity: 1000 }, 'no quantity'],
    ['a shop', { shopId: 'ak-gaya' }, 'no shop'],
    ['an event', { eventId: 'ramadan' }, 'no event'],
    ['a price before discount', { priceBeforeDiscount: 9000 }, 'no price before discount'],
    ['a period', { periodStart: '2026-11', periodEnd: '2026-11' }, 'no period'],
    ['a refund mark', { refund: true }, 'no refund mark'],
    ['a "to finish" mark', { toFinish: true }, 'no “to finish” mark'],
    ['a typed rate', { walletId: seed.usdWallet, rate: 20 }, 'no rate of its own'],
  ])(
    'is refused with %s, when it is added and when it is changed',
    async (_name, extra, reason) => {
      const failure = addTransaction(debt(extra))
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow(reason)
      expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])

      const row = await addTransaction(debt())
      await expect(changeTransaction(row.id, extra)).rejects.toThrow(reason)
      expect(await stored(row.id)).toEqual(row)
      expect(await peopleOf(row.id)).toEqual(['ali'])
    },
  )

  it('is refused with no direction', async () => {
    const failure = addTransaction(debt({ direction: undefined }))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('either money in or money out')
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it('is the only one with a direction', async () => {
    const reason = 'Only a debt transaction has a direction.'
    await expect(addTransaction(draft({ direction: 'in' }))).rejects.toThrow(reason)
    await expect(addTransaction(draft({ categoryId: null, direction: 'in' }))).rejects.toThrow(
      reason,
    )
    const row = await addTransaction(draft())
    await expect(changeTransaction(row.id, { direction: 'in' })).rejects.toThrow(reason)
  })

  it('keeps its sign through a change, unless the direction is given', async () => {
    const { id } = await addTransaction(
      debt({ direction: 'in', originalAmount: 100, originalCurrency: 'USD' }),
    )
    await changeTransaction(id, { note: 'the car', amount: 700, personIds: ['wife'] })
    expect(await stored(id)).toMatchObject({ amount: 700, original_amount: 100, note: 'the car' })
    expect(await peopleOf(id)).toEqual(['wife'])

    await changeTransaction(id, { direction: 'out' })
    expect(await stored(id)).toMatchObject({ amount: -700, original_amount: -100 })
  })

  it('takes the rate of the list for a new date', async () => {
    await insertUsdRate(20, '2026-12-10')
    const { id } = await addTransaction(debt({ walletId: seed.usdWallet, date: '2026-12-15' }))
    expect(await stored(id)).toMatchObject({ rate: 20 })

    await changeTransaction(id, { date: '2026-12-05' })
    expect(await stored(id)).toMatchObject({ rate: 19.5, date: '2026-12-05' })
  })

  it('never leaves Debt, and an ordinary transaction never enters it', async () => {
    const lent = await addTransaction(debt())
    for (const categoryId of [seed.expense, null]) {
      await expect(changeTransaction(lent.id, { categoryId })).rejects.toThrow(
        'A debt transaction stays in Debt.',
      )
    }
    const taxi = await addTransaction(draft({ personIds: ['ali'] }))
    await expect(
      changeTransaction(taxi.id, { categoryId: 'debt', direction: 'out' }),
    ).rejects.toThrow('Debt is only for money that you and a person owe each other.')
  })

  it('is deleted and restored as any other', async () => {
    const lent = await addTransaction(debt())
    const deleted = await deleteTransaction(lent.id)
    expect(await balanceOfWallet()).toBe(0)

    await restoreTransaction(deleted)
    expect(await stored(lent.id)).toEqual(lent)
    expect(await peopleOf(lent.id)).toEqual(['ali'])
  })
})

const insertCorrection = async (amount: number, itemId: string | null = null) => {
  const { id } = await addTransaction(draft({ itemId }))
  await tx.execute(
    "UPDATE transactions SET category_id = 'correction', amount = ?, created_at = ? WHERE id = ?",
    [amount, '2099-01-01T00:00:00.000Z', id],
  )
  return id
}

describe('a correction', () => {
  beforeEach(() => insertCategory('correction', null))

  it.each([
    [1250, 900],
    [-1250, -900],
  ])('of %i keeps its sign when it is changed', async (amount, changed) => {
    const id = await insertCorrection(amount)
    await changeTransaction(id, { note: 'wrong count' })
    expect(await stored(id)).toMatchObject({ amount, note: 'wrong count' })

    await changeTransaction(id, { amount: 900, categoryId: 'correction' })
    expect(await stored(id)).toMatchObject({ amount: changed, category_id: 'correction' })
  })

  const cashBalance = async () => {
    const wallets = await compiled(walletsQuery)
    return wallets.find(({ id }) => id === seed.tmtWallet)!.balance
  }

  it.each([
    ['a minus one to an expense category', -1250, seed.expense, 0],
    ['a minus one to Commission', -1250, 'commission', 0],
    ['a plus one to an income category', 1250, seed.income, 0],
    ['a plus one to an expense category, as a refund', 1250, seed.expense, 1],
  ])(
    'moves %s with its amount and the balance unchanged',
    async (_name, amount, categoryId, refund) => {
      await insertCategory('commission', 'expense')
      const id = await insertCorrection(amount)
      expect(await cashBalance()).toBe(amount)

      await changeTransaction(id, { categoryId })

      expect(await compiled(transactionsByIdsQuery([id]))).toMatchObject([
        { amount, categoryId, refund, toFinish: 0 },
      ])
      expect(await cashBalance()).toBe(amount)
    },
  )

  it.each([
    ['income for a minus one', -1250, seed.income, 'needs an expense category'],
    ['Debt', 1250, 'debt', 'Debt is only for'],
    ['Transfer', -1250, 'transfer', 'Transfer is only for'],
    ['no category', -1250, null, 'A correction needs an expense or income category'],
  ])('is refused %s', async (_name, amount, categoryId, reason) => {
    await insertCategory('debt', null)
    await insertCategory('transfer', null)
    const id = await insertCorrection(amount)

    const change = changeTransaction(id, { categoryId })
    await expect(change).rejects.toThrow(IntegrityError)
    await expect(change).rejects.toThrow(reason)
    expect(await stored(id)).toMatchObject({ amount, category_id: 'correction', to_finish: 0 })
  })

  it('is an ordinary transaction once it has a category', async () => {
    await insertItem('taxi ride')
    await insertPerson('wife')
    await insertShop()
    const id = await insertCorrection(-1250)
    await changeTransaction(id, { categoryId: seed.expense })

    await changeTransaction(id, {
      itemId: 'taxi ride',
      personIds: ['wife'],
      shopId: 'ak-gaya',
      categoryId: seed.income,
    })

    expect(await stored(id)).toMatchObject({
      amount: 1250,
      item_id: 'taxi ride',
      shop_id: 'ak-gaya',
      category_id: seed.income,
    })
    expect(await peopleOf(id)).toEqual(['wife'])
    await expect(changeTransaction(id, { categoryId: 'correction' })).rejects.toThrow(
      'Correction is only made by counting a wallet.',
    )
  })

  it('changes its date, wallet and tags with the sign kept', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await insertTag('home')
    const id = await insertCorrection(1250)

    await changeTransaction(id, {
      date: '2026-12-10',
      walletId: seed.usdWallet,
      tagIds: ['home'],
    })

    expect(await stored(id)).toMatchObject({
      amount: 1250,
      date: '2026-12-10',
      wallet_id: seed.usdWallet,
      category_id: 'correction',
    })
    expect(await tagsOf(id)).toEqual(['home'])
  })

  it('cannot be a refund', async () => {
    const id = await insertCorrection(1250)
    await expect(changeTransaction(id, { refund: true })).rejects.toThrow(
      'A refund needs an expense category.',
    )
  })

  it('never counts as the last use of its item', async () => {
    await insertItem('potato')
    await enter('potato', seed.expense, '2026-12-01T10:00:00.000Z')
    await insertCorrection(-1250, 'potato')

    expect(await compiled(lastCategoryOfItemsQuery)).toEqual([
      { itemId: 'potato', categoryId: seed.expense },
    ])
  })
})

describe('adding a transaction with people', () => {
  beforeEach(async () => {
    await insertPerson('wife')
    await insertPerson('son')
  })

  it('writes one link row per person', async () => {
    const row = await addTransaction(draft({ personIds: ['wife', 'son'] }))

    const rows = await links(row.id)
    expect(await peopleOf(row.id)).toEqual(['son', 'wife'])
    expect(new Set(rows.map((link) => link.id)).size).toBe(2)
  })

  it('stores a person typed twice once', async () => {
    const row = await addTransaction(draft({ personIds: ['wife', 'wife'] }))
    expect(await peopleOf(row.id)).toEqual(['wife'])
  })

  it('stores no link for a transaction with no people', async () => {
    const row = await addTransaction(draft())
    expect(await links(row.id)).toEqual([])
  })

  it('refuses a person that is gone and stores nothing', async () => {
    const failure = addTransaction(draft({ personIds: ['wife', 'nobody'] }))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The person no longer exists')
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
    expect(await tx.getAll('SELECT id FROM transaction_people')).toEqual([])
  })
})

describe('adding a transaction with an event and a shop', () => {
  beforeEach(async () => {
    await insertEvent()
    await insertShop()
  })

  it('keeps the event and the shop', async () => {
    const row = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))
    expect(await stored(row.id)).toMatchObject({ event_id: 'ramadan', shop_id: 'ak-gaya' })
  })

  it('keeps no event and no shop when none is given', async () => {
    const row = await addTransaction(draft())
    expect(await stored(row.id)).toMatchObject({ event_id: null, shop_id: null })
  })

  it.each([
    ['an event', { eventId: 'nowhere' }, 'The event no longer exists'],
    ['a shop', { shopId: 'nowhere' }, 'The shop no longer exists'],
  ])('refuses %s that is gone and stores nothing', async (_name, extra, message) => {
    const failure = addTransaction(draft(extra))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(message)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })
})

describe('adding a transaction with tags', () => {
  beforeEach(async () => {
    await insertTag('home-ag')
    await insertTag('gift')
  })

  it('writes one link row per tag', async () => {
    const row = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))

    const rows = await tagLinks(row.id)
    expect(await tagsOf(row.id)).toEqual(['gift', 'home-ag'])
    expect(new Set(rows.map((link) => link.id)).size).toBe(2)
  })

  it('stores a tag typed twice once', async () => {
    const row = await addTransaction(draft({ tagIds: ['gift', 'gift'] }))
    expect(await tagsOf(row.id)).toEqual(['gift'])
  })

  it('stores no link for a transaction with no tags', async () => {
    const row = await addTransaction(draft())
    expect(await tagLinks(row.id)).toEqual([])
  })

  it('refuses a tag that is gone and stores nothing', async () => {
    const failure = addTransaction(draft({ tagIds: ['gift', 'nobody'] }))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The tag no longer exists')
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
    expect(await tx.getAll('SELECT id FROM transaction_tags')).toEqual([])
  })
})

describe('reading transactions', () => {
  it('lists a month, newest day first and in entering order within a day', async () => {
    const first = await addTransaction(draft({ date: '2026-12-02' }))
    const second = await addTransaction(draft({ date: '2026-12-18', amount: 100 }))
    const third = await addTransaction(draft({ date: '2026-12-18', amount: 200 }))
    await addTransaction(draft({ date: '2026-11-30' }))
    await addTransaction(draft({ date: '2027-01-01' }))

    const rows = await compiled(transactionsOfMonthQuery('2026-12'))
    expect(rows.map((row) => row.id)).toEqual([second.id, third.id, first.id])
    expect(rows[0]).toMatchObject({
      date: '2026-12-18',
      walletId: seed.tmtWallet,
      amount: -100,
      rate: 1,
      categoryId: seed.expense,
      toFinish: 0,
    })
  })

  it('lists only one wallet when given one', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await addTransaction(draft())
    const dollars = await addTransaction(draft({ walletId: seed.usdWallet }))

    const rows = await compiled(transactionsOfMonthQuery('2026-12', seed.usdWallet))
    expect(rows.map((row) => row.id)).toEqual([dollars.id])
  })

  it('returns the people of each transaction, as a JSON list of ids', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    const both = await addTransaction(draft({ personIds: ['wife', 'son'] }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(
      month.map((row) => [row.id as string, JSON.parse(row.personIds as string) as string[]]),
    )
    expect(byId[both.id]!.toSorted(byName)).toEqual(['son', 'wife'])
    expect(byId[none.id]).toEqual([])

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    const chosenIds = JSON.parse(chosen[0]!.personIds as string) as string[]
    expect(chosenIds.toSorted(byName)).toEqual(['son', 'wife'])
  })

  it('returns the people and the tags by name, ignoring letter case', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    await insertPerson('Zoe')
    await insertTag('kids')
    await insertTag('Home')
    const row = await addTransaction(
      draft({ personIds: ['wife', 'Zoe'], tagIds: ['kids', 'Home'] }),
    )
    await changeTransaction(row.id, { personIds: ['wife', 'Zoe', 'son'] })

    const [found] = await compiled(transactionsByIdsQuery([row.id]))
    expect(JSON.parse(found!.personIds as string)).toEqual(['son', 'wife', 'Zoe'])
    expect(JSON.parse(found!.tagIds as string)).toEqual(['Home', 'kids'])
  })

  it('returns the event and the shop of each transaction', async () => {
    await insertEvent()
    await insertShop()
    const both = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(month.map((row) => [row.id as string, row]))
    expect(byId[both.id]).toMatchObject({ eventId: 'ramadan', shopId: 'ak-gaya' })
    expect(byId[none.id]).toMatchObject({ eventId: null, shopId: null })

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    expect(chosen[0]).toMatchObject({ eventId: 'ramadan', shopId: 'ak-gaya' })
  })

  it('returns the tags of each transaction, as a JSON list of ids', async () => {
    await insertTag('home-ag')
    await insertTag('gift')
    const both = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))
    const none = await addTransaction(draft())

    const month = await compiled(transactionsOfMonthQuery('2026-12'))
    const byId = Object.fromEntries(
      month.map((row) => [row.id as string, JSON.parse(row.tagIds as string) as string[]]),
    )
    expect(byId[both.id]!.toSorted(byName)).toEqual(['gift', 'home-ag'])
    expect(byId[none.id]).toEqual([])

    const chosen = await compiled(transactionsByIdsQuery([both.id]))
    const chosenIds = JSON.parse(chosen[0]!.tagIds as string) as string[]
    expect(chosenIds.toSorted(byName)).toEqual(['gift', 'home-ag'])
  })

  it('reads a row stored before receipts and discounts as a single one with neither', async () => {
    await tx.execute(
      'INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at, event_id, shop_id) VALUES (?, ?, ?, ?, 1, ?, NULL, ?, 0, ?, ?, NULL, NULL)',
      ['old', '2026-12-18', seed.tmtWallet, -1500, seed.expense, 'lunch', 'now', 'now'],
    )
    expect(await compiled(transactionsOfMonthQuery('2026-12'))).toMatchObject([
      {
        id: 'old',
        amount: -1500,
        note: 'lunch',
        receiptId: null,
        position: null,
        priceBeforeDiscount: null,
      },
    ])
  })

  it('lists the transactions with the given ids', async () => {
    const one = await addTransaction(draft())
    await addTransaction(draft())
    const three = await addTransaction(draft())

    const rows = await compiled(transactionsByIdsQuery([three.id, one.id]))
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set([one.id, three.id]))
    expect(await compiled(transactionsByIdsQuery([]))).toEqual([])
  })
})

async function enter(itemId: string, categoryId: string | null, createdAt: string) {
  const row = await addTransaction(draft({ itemId, categoryId }))
  await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [createdAt, row.id])
}

describe('whether any transaction exists', () => {
  it('is told by a query that finds one only after a transaction is added', async () => {
    expect(await compiled(transactionsExistQuery)).toEqual([])
    await addTransaction(draft())
    expect(await compiled(transactionsExistQuery)).toHaveLength(1)
  })
})

describe('the category last used with an item', () => {
  it('is the category of the newest transaction with that item', async () => {
    await insertItem('potato')
    await insertItem('bread')
    await insertCategory('category-food', 'expense')
    await enter('potato', seed.expense, '2026-12-01T10:00:00.000Z')
    await enter('potato', 'category-food', '2026-12-05T10:00:00.000Z')
    await enter('potato', seed.income, '2026-12-03T10:00:00.000Z')
    await enter('bread', seed.expense, '2026-12-02T10:00:00.000Z')

    const rows = await compiled(lastCategoryOfItemsQuery)
    expect(rows).toHaveLength(2)
    expect(rows).toContainEqual({ itemId: 'potato', categoryId: 'category-food' })
    expect(rows).toContainEqual({ itemId: 'bread', categoryId: seed.expense })
  })

  it('skips transactions with no category, and items never used', async () => {
    await insertItem('potato')
    await insertItem('bread')
    await enter('potato', seed.expense, '2026-12-01T10:00:00.000Z')
    await enter('potato', null, '2026-12-05T10:00:00.000Z')
    await addTransaction(draft({ itemId: null }))

    expect(await compiled(lastCategoryOfItemsQuery)).toEqual([
      { itemId: 'potato', categoryId: seed.expense },
    ])
  })
})

describe('changing a transaction', () => {
  it('keeps what is not changed, and the id and creation time', async () => {
    const row = await addTransaction(draft({ note: 'old' }))

    await changeTransaction(row.id, { note: 'new' })

    expect(await stored(row.id)).toMatchObject({
      id: row.id,
      note: 'new',
      amount: -1500,
      category_id: seed.expense,
      created_at: row.created_at,
    })
  })

  it('keeps the event and the shop when other fields change', async () => {
    await insertEvent()
    await insertShop()
    const row = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))

    await changeTransaction(row.id, { note: 'later' })
    expect(await stored(row.id)).toMatchObject({ event_id: 'ramadan', shop_id: 'ak-gaya' })
  })

  it('takes people as the whole new set and keeps the rows of the links that stayed', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    await insertPerson('mother')
    const row = await addTransaction(draft({ personIds: ['wife', 'son'] }))
    const before = await links(row.id)
    const wifeRow = before.find((link) => link.person_id === 'wife')

    await changeTransaction(row.id, { personIds: ['wife', 'mother', 'mother'] })

    expect(await peopleOf(row.id)).toEqual(['mother', 'wife'])
    const after = await links(row.id)
    expect(after.find((link) => link.person_id === 'wife')).toEqual(wifeRow)
  })

  it('takes tags as the whole new set and keeps the rows of the links that stayed', async () => {
    await insertTag('home-ag')
    await insertTag('gift')
    await insertTag('work')
    const row = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))
    const before = await tagLinks(row.id)
    const giftRow = before.find((link) => link.tag_id === 'gift')

    await changeTransaction(row.id, { tagIds: ['gift', 'work'] })

    expect(await tagsOf(row.id)).toEqual(['gift', 'work'])
    const after = await tagLinks(row.id)
    expect(after.find((link) => link.tag_id === 'gift')).toEqual(giftRow)
  })

  it('removes every person and tag when the new set is empty, and leaves them when not given', async () => {
    await insertPerson('wife')
    await insertTag('gift')
    const row = await addTransaction(draft({ personIds: ['wife'], tagIds: ['gift'] }))

    await changeTransaction(row.id, { note: 'later' })
    expect(await peopleOf(row.id)).toEqual(['wife'])
    expect(await tagsOf(row.id)).toEqual(['gift'])

    await changeTransaction(row.id, { personIds: [], tagIds: [] })
    expect(await links(row.id)).toEqual([])
    expect(await tagLinks(row.id)).toEqual([])
  })

  it('leaves the links of other transactions alone', async () => {
    await insertPerson('wife')
    const one = await addTransaction(draft({ personIds: ['wife'] }))
    const other = await addTransaction(draft({ personIds: ['wife'] }))

    await changeTransaction(one.id, { personIds: [] })
    expect(await peopleOf(other.id)).toEqual(['wife'])
  })

  it('refuses a person or a tag that is gone and changes nothing', async () => {
    await insertPerson('wife')
    await insertTag('gift')
    const row = await addTransaction(draft({ personIds: ['wife'], tagIds: ['gift'] }))

    const noPerson = changeTransaction(row.id, { note: 'x', personIds: ['wife', 'nobody'] })
    await expect(noPerson).rejects.toThrow('The person no longer exists')
    const noTag = changeTransaction(row.id, { note: 'x', tagIds: ['nobody'] })
    await expect(noTag).rejects.toThrow('The tag no longer exists')

    expect(await peopleOf(row.id)).toEqual(['wife'])
    expect(await tagsOf(row.id)).toEqual(['gift'])
    expect(await stored(row.id)).toMatchObject({ note: '' })
  })

  it('sets and clears the event and the shop, and refuses ones that are gone', async () => {
    await insertEvent()
    await insertShop()
    const row = await addTransaction(draft())

    await changeTransaction(row.id, { eventId: 'ramadan', shopId: 'ak-gaya' })
    expect(await stored(row.id)).toMatchObject({ event_id: 'ramadan', shop_id: 'ak-gaya' })

    await changeTransaction(row.id, { eventId: null, shopId: null })
    expect(await stored(row.id)).toMatchObject({ event_id: null, shop_id: null })

    await expect(changeTransaction(row.id, { eventId: 'nowhere' })).rejects.toThrow(
      'The event no longer exists',
    )
    await expect(changeTransaction(row.id, { shopId: 'nowhere' })).rejects.toThrow(
      'The shop no longer exists',
    )
  })

  it('keeps the minus when the amount changes, and the plus of an income', async () => {
    const out = await addTransaction(draft())
    const incoming = await addTransaction(draft({ categoryId: seed.income }))

    await changeTransaction(out.id, { amount: 700 })
    await changeTransaction(incoming.id, { amount: 800 })

    expect(await stored(out.id)).toMatchObject({ amount: -700 })
    expect(await stored(incoming.id)).toMatchObject({ amount: 800 })
  })

  it('flips the sign when the category is of the other kind, in both directions', async () => {
    const row = await addTransaction(draft())

    await changeTransaction(row.id, { categoryId: seed.income })
    expect(await stored(row.id)).toMatchObject({ amount: 1500, category_id: seed.income })

    await changeTransaction(row.id, { categoryId: seed.expense })
    expect(await stored(row.id)).toMatchObject({ amount: -1500 })
  })

  it('keeps the sign when the new category is of the same kind', async () => {
    await insertCategory('category-food', 'expense')
    const row = await addTransaction(draft())

    await changeTransaction(row.id, { categoryId: 'category-food' })
    expect(await stored(row.id)).toMatchObject({ amount: -1500, category_id: 'category-food' })
  })

  it('marks to finish and makes the amount minus when the category is cleared', async () => {
    const row = await addTransaction(draft({ categoryId: seed.income }))

    await changeTransaction(row.id, { categoryId: null })

    expect(await stored(row.id)).toMatchObject({ category_id: null, amount: -1500, to_finish: 1 })
  })

  it('clears "to finish" only with a category', async () => {
    const without = await addTransaction(draft({ categoryId: null }))
    const withCategory = await addTransaction(draft({ toFinish: true }))

    const failure = changeTransaction(without.id, { toFinish: false })
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('category')
    expect(await stored(without.id)).toMatchObject({ to_finish: 1 })

    await changeTransaction(withCategory.id, { toFinish: false })
    expect(await stored(withCategory.id)).toMatchObject({ to_finish: 0 })
    await changeTransaction(without.id, { categoryId: seed.expense, toFinish: false })
    expect(await stored(without.id)).toMatchObject({ to_finish: 0 })
  })

  it('refuses to clear an amount', async () => {
    const row = await addTransaction(draft())

    const failure = changeTransaction(row.id, { amount: 0 })
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('amount')
    expect(await stored(row.id)).toMatchObject({ amount: -1500 })
  })

  it('takes the rate valid then for a new wallet, and for a new date alone', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')
    const row = await addTransaction(draft())

    await changeTransaction(row.id, { walletId: seed.usdWallet })
    expect(await stored(row.id)).toMatchObject({ rate: 19.5, amount: -1500 })

    await changeTransaction(row.id, { date: '2026-12-21' })
    expect(await stored(row.id)).toMatchObject({ rate: 20, amount: -1500, date: '2026-12-21' })

    await changeTransaction(row.id, { walletId: seed.tmtWallet })
    expect(await stored(row.id)).toMatchObject({ rate: 1 })
  })

  it('leaves the rate alone when only another field changes', async () => {
    await insertUsdRate(19.5, '2026-12-01')
    const row = await addTransaction(draft({ walletId: seed.usdWallet }))
    await tx.execute('UPDATE rates SET rate = 25 WHERE currency = ?', ['USD'])

    await changeTransaction(row.id, { note: 'x' })
    expect(await stored(row.id)).toMatchObject({ rate: 19.5 })
  })

  it('refuses a date with no rate and changes nothing', async () => {
    await insertUsdRate(19.5, '2026-12-10')
    const row = await addTransaction(draft({ walletId: seed.usdWallet, date: '2026-12-18' }))

    await expect(changeTransaction(row.id, { date: '2026-12-01' })).rejects.toThrow(
      'No USD rate on 1 Dec',
    )
    expect(await stored(row.id)).toMatchObject({ date: '2026-12-18' })
  })

  it('keeps an archived wallet or category it already has, but refuses to choose one', async () => {
    await insertWallet('wallet-old', 'TMT')
    await insertCategory('category-old', 'expense')
    await insertCategory('category-new', 'expense', 1)
    await insertWallet('wallet-new', 'TMT', 1)
    const row = await addTransaction(draft({ walletId: 'wallet-old', categoryId: 'category-old' }))
    await tx.execute('UPDATE wallets SET archived = 1 WHERE id = ?', ['wallet-old'])
    await tx.execute('UPDATE categories SET archived = 1 WHERE id = ?', ['category-old'])

    await changeTransaction(row.id, { note: 'still fine', amount: 900 })
    expect(await stored(row.id)).toMatchObject({ note: 'still fine', amount: -900 })

    await expect(changeTransaction(row.id, { walletId: 'wallet-new' })).rejects.toThrow('archived')
    await expect(changeTransaction(row.id, { categoryId: 'category-new' })).rejects.toThrow(
      'archived',
    )
  })

  it('sets and clears the item, and refuses one that is gone', async () => {
    await insertItem('potato')
    const row = await addTransaction(draft())

    await changeTransaction(row.id, { itemId: 'potato' })
    expect(await stored(row.id)).toMatchObject({ item_id: 'potato' })
    await changeTransaction(row.id, { itemId: null })
    expect(await stored(row.id)).toMatchObject({ item_id: null })

    await expect(changeTransaction(row.id, { itemId: 'nowhere' })).rejects.toThrow(IntegrityError)
  })

  it('refuses a transaction that is gone, and an empty date or wallet', async () => {
    const row = await addTransaction(draft())

    await expect(changeTransaction('nowhere', { note: 'x' })).rejects.toThrow(IntegrityError)
    await expect(changeTransaction(row.id, { date: '' })).rejects.toThrow('date')
    await expect(changeTransaction(row.id, { walletId: '' })).rejects.toThrow('wallet')
  })

  it('moves the updated time', async () => {
    const row = await addTransaction(draft())
    await tx.execute('UPDATE transactions SET updated_at = ? WHERE id = ?', ['then', row.id])

    await changeTransaction(row.id, { note: 'x' })
    expect((await stored(row.id))!.updated_at).not.toBe('then')
  })
})

describe('the rate of one transaction', () => {
  const inDollars = (extra = {}) => draft({ walletId: seed.usdWallet, ...extra })

  it('is stored on that row only, and leaves every other row and the rate list as they were', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    const other = await addTransaction(inDollars())
    const rates = await tx.getAll('SELECT * FROM rates')
    const otherBefore = await stored(other.id)

    const typed = await addTransaction(inDollars({ rate: 19.5 }))
    const changed = await addTransaction(inDollars())
    await changeTransaction(changed.id, { rate: 20.5 })

    expect(await stored(typed.id)).toMatchObject({ rate: 19.5, amount: -1500 })
    expect(await stored(changed.id)).toMatchObject({ rate: 20.5, amount: -1500 })
    expect(await stored(other.id)).toEqual(otherBefore)
    expect(await tx.getAll('SELECT * FROM rates')).toEqual(rates)
  })

  it('needs no entry in the list for that day', async () => {
    await expect(addTransaction(inDollars())).rejects.toThrow('No USD rate on 18 Dec')

    const { id } = await addTransaction(inDollars({ rate: 19.5 }))
    expect(await stored(id)).toMatchObject({ rate: 19.5 })
    await changeTransaction(id, { date: '2026-12-10' })
    expect(await stored(id)).toMatchObject({ rate: 19.5, date: '2026-12-10' })
  })

  it.each([
    ['zero', seed.usdWallet, 0, 'A rate must be above zero.'],
    ['below zero', seed.usdWallet, -1, 'A rate must be above zero.'],
    ['not a number', seed.usdWallet, NaN, 'A rate must be above zero.'],
    ['of a main currency wallet', seed.tmtWallet, 19.5, 'TMT is the main currency'],
  ])('is refused when it is %s', async (_name, walletId, rate, reason) => {
    await insertUsdRate(19.2, '2026-12-01')
    const { id } = await addTransaction(draft({ walletId }))
    const before = await stored(id)

    await expect(addTransaction(draft({ walletId, rate }))).rejects.toThrow(IntegrityError)
    await expect(addTransaction(draft({ walletId, rate }))).rejects.toThrow(reason)
    await expect(changeTransaction(id, { rate })).rejects.toThrow(reason)
    expect(await tx.getAll('SELECT * FROM transactions')).toEqual([before])
  })

  it('is kept through a date change when it was typed, also when it equals the list', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')
    const typed = await addTransaction(inDollars({ rate: 19.5 }))
    const asListed = await addTransaction(inDollars({ rate: 19.2 }))
    const listed = await addTransaction(inDollars())

    for (const { id } of [typed, asListed, listed]) {
      await changeTransaction(id, { date: '2026-12-21' })
    }

    expect(await stored(typed.id)).toMatchObject({ rate: 19.5, date: '2026-12-21' })
    expect(await stored(asListed.id)).toMatchObject({ rate: 19.2, date: '2026-12-21' })
    expect(await stored(listed.id)).toMatchObject({ rate: 20, date: '2026-12-21' })
  })

  it('follows the list to a new date when it came from there, also after the list was corrected', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')
    const { id } = await addTransaction(inDollars())
    await tx.execute('UPDATE rates SET rate = 19.3 WHERE start_date = ?', ['2026-12-01'])

    await changeTransaction(id, { date: '2026-12-21' })

    expect(await stored(id)).toMatchObject({ rate: 20 })
  })

  it('is marked as typed until it is cleared or the wallet is of another currency', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    await insertWallet('wallet-usd-2', 'USD')
    const { id } = await addTransaction(inDollars())
    const mark = async () => (await stored(id))!.rate_typed

    expect(await mark()).toBe(0)
    await changeTransaction(id, { rate: 19.5 })
    expect(await mark()).toBe(1)
    await changeTransaction(id, { note: 'x', walletId: 'wallet-usd-2' })
    expect(await mark()).toBe(1)
    await changeTransaction(id, { rate: null })
    expect(await mark()).toBe(0)
    await changeTransaction(id, { rate: 19.5 })
    await changeTransaction(id, { walletId: seed.tmtWallet })
    expect(await mark()).toBe(0)
  })

  it('is kept in another wallet of the same currency, and taken from the list in one of another', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    await insertWallet('wallet-usd-2', 'USD')
    await insertWallet('wallet-eur', 'EUR')
    await tx.execute(
      'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['EUR', 'EUR', 22, '2026-12-01', 'now', 'now'],
    )
    const { id } = await addTransaction(inDollars({ rate: 19.5 }))

    await changeTransaction(id, { walletId: 'wallet-usd-2' })
    expect(await stored(id)).toMatchObject({ rate: 19.5 })
    await changeTransaction(id, { walletId: 'wallet-eur' })
    expect(await stored(id)).toMatchObject({ rate: 22 })
    await changeTransaction(id, { rate: 21 })
    await changeTransaction(id, { walletId: seed.tmtWallet })
    expect(await stored(id)).toMatchObject({ rate: 1 })
  })

  it('is still typed once a deleted transaction is restored', async () => {
    const { id } = await addTransaction(inDollars({ rate: 19.5 }))
    await restoreTransaction(await deleteTransaction(id))
    expect(await stored(id)).toMatchObject({ rate: 19.5, rate_typed: 1 })
  })

  it('goes back to the rate of the list for the date of the row when it is cleared', async () => {
    await insertUsdRate(19.2, '2026-12-01')
    await insertUsdRate(20, '2026-12-20')
    const { id } = await addTransaction(inDollars({ rate: 19.5 }))

    await changeTransaction(id, { rate: null })
    expect(await stored(id)).toMatchObject({ rate: 19.2 })
    await changeTransaction(id, { rate: 19.5 })
    await changeTransaction(id, { rate: null, date: '2026-12-21' })
    expect(await stored(id)).toMatchObject({ rate: 20 })

    const inMain = await addTransaction(draft())
    await changeTransaction(inMain.id, { rate: null })
    expect(await stored(inMain.id)).toMatchObject({ rate: 1 })
  })
})

describe('the price before discount', () => {
  const tooLow = 'The price before discount must be more than the amount.'

  it('is stored with the sign of the amount, and is empty when none is given', async () => {
    const out = await addTransaction(draft({ priceBeforeDiscount: 2100 }))
    const incoming = await addTransaction(
      draft({ categoryId: seed.income, priceBeforeDiscount: 2100 }),
    )
    const plain = await addTransaction(draft())

    expect(await stored(out.id)).toMatchObject({ amount: -1500, price_before_discount: -2100 })
    expect(await stored(incoming.id)).toMatchObject({ amount: 1500, price_before_discount: 2100 })
    expect(await stored(plain.id)).toMatchObject({ price_before_discount: null })
  })

  it('is returned with the transaction, by month and by id', async () => {
    const { id } = await addTransaction(draft({ priceBeforeDiscount: 2100 }))

    expect(await compiled(transactionsOfMonthQuery('2026-12'))).toMatchObject([
      { id, priceBeforeDiscount: -2100 },
    ])
    expect(await compiled(transactionsByIdsQuery([id]))).toMatchObject([
      { id, priceBeforeDiscount: -2100 },
    ])
  })

  it.each([
    ['equal to', 1500],
    ['below', 1499],
  ])('is refused when it is %s the amount', async (_name, priceBeforeDiscount) => {
    const failure = addTransaction(draft({ priceBeforeDiscount }))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(tooLow)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it('is set, kept by other changes, and cleared', async () => {
    const { id } = await addTransaction(draft())

    await changeTransaction(id, { priceBeforeDiscount: 2100 })
    expect(await stored(id)).toMatchObject({ amount: -1500, price_before_discount: -2100 })
    await changeTransaction(id, { note: 'on sale', amount: 1600 })
    expect(await stored(id)).toMatchObject({ amount: -1600, price_before_discount: -2100 })
    await changeTransaction(id, { priceBeforeDiscount: null })
    expect(await stored(id)).toMatchObject({ amount: -1600, price_before_discount: null })
  })

  it('flips with the amount when the category is of the other kind, in both directions', async () => {
    const { id } = await addTransaction(draft({ priceBeforeDiscount: 2100 }))

    await changeTransaction(id, { categoryId: seed.income })
    expect(await stored(id)).toMatchObject({ amount: 1500, price_before_discount: 2100 })
    await changeTransaction(id, { categoryId: null })
    expect(await stored(id)).toMatchObject({ amount: -1500, price_before_discount: -2100 })
  })

  it.each([
    ['a price not above the amount', { priceBeforeDiscount: 1500 }],
    ['an amount that reaches the price', { amount: 2100 }],
  ])('refuses %s and changes nothing', async (_name, change) => {
    const { id } = await addTransaction(draft({ priceBeforeDiscount: 2100 }))
    const before = await stored(id)

    await expect(changeTransaction(id, change)).rejects.toThrow(tooLow)
    expect(await stored(id)).toEqual(before)
  })

  it('comes back when a deleted transaction is restored', async () => {
    const { id } = await addTransaction(draft({ priceBeforeDiscount: 2100 }))

    await restoreTransaction(await deleteTransaction(id))
    expect(await stored(id)).toMatchObject({ amount: -1500, price_before_discount: -2100 })
  })
})

describe('the period', () => {
  const october = { periodStart: '2026-10', periodEnd: '2026-10' }
  const halfYear = { periodStart: '2026-06', periodEnd: '2026-11' }

  it.each([
    ['one month', october],
    ['several months', halfYear],
  ])('is stored for %s, and read back by month and by id', async (_name, period) => {
    const row = await addTransaction(draft(period))

    expect(await stored(row.id)).toMatchObject({
      period_start: period.periodStart,
      period_end: period.periodEnd,
    })
    // The month is that of the date, whatever the period says.
    expect(await compiled(transactionsOfMonthQuery('2026-12'))).toMatchObject([period])
    expect(await compiled(transactionsOfMonthQuery('2026-10'))).toEqual([])
    expect(await compiled(transactionsByIdsQuery([row.id]))).toMatchObject([period])
  })

  it('is on an income as on an expense, and is empty when none is given', async () => {
    const income = await addTransaction(draft({ ...october, categoryId: seed.income }))
    const plain = await addTransaction(draft())

    expect(await stored(income.id)).toMatchObject({ amount: 1500, period_start: '2026-10' })
    expect(await stored(plain.id)).toMatchObject({ period_start: null, period_end: null })
  })

  const refusals: [string, Record<string, unknown>, string][] = [
    ['no last month', { periodStart: '2026-10', periodEnd: null }, 'both its months'],
    ['no first month', { periodStart: null, periodEnd: '2026-10' }, 'both its months'],
    ['months in the wrong order', { periodStart: '2026-11', periodEnd: '2026-06' }, 'is before'],
    ['a month 13', { periodStart: '2026-13', periodEnd: '2026-13' }, 'There is no month 2026-13'],
    ['a day', { periodStart: '2026-10-01', periodEnd: '2026-10-01' }, 'Type months'],
    ['empty text', { periodStart: '', periodEnd: '' }, 'Type months'],
  ]

  it.each(refusals)('refuses to add %s', async (_name, period, reason) => {
    const failure = addTransaction(draft(period))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(reason)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each(refusals)('refuses to change a transaction to %s', async (_name, period, reason) => {
    const row = await addTransaction(draft(halfYear))

    await expect(changeTransaction(row.id, period)).rejects.toThrow(reason)
    expect(await stored(row.id)).toEqual(row)
  })

  it('is set, kept by other changes, and cleared', async () => {
    const { id } = await addTransaction(draft())

    await changeTransaction(id, halfYear)
    await changeTransaction(id, { note: 'fee', amount: 900, date: '2026-12-01' })
    expect(await stored(id)).toMatchObject({
      amount: -900,
      period_start: '2026-06',
      period_end: '2026-11',
    })
    await changeTransaction(id, { periodStart: null, periodEnd: null })
    expect(await stored(id)).toMatchObject({ period_start: null, period_end: null, note: 'fee' })
  })

  it('comes back when a deleted transaction is restored', async () => {
    const row = await addTransaction(draft(halfYear))

    await restoreTransaction(await deleteTransaction(row.id))
    expect(await stored(row.id)).toEqual(row)
  })
})

describe('the original amount', () => {
  const fifty = { originalAmount: 5000, originalCurrency: 'USD' as const }
  const storedFifty = { original_amount: -5000, original_currency: 'USD' }

  beforeEach(() => insertUsdRate(19.5, '2026-12-01'))

  it('is stored beside the paid amount and leaves that and the rate as they are', async () => {
    const { id } = await addTransaction(draft({ amount: 90_000, ...fifty }))
    const plain = await addTransaction(draft({ amount: 90_000 }))

    expect(await stored(id)).toMatchObject({ amount: -90_000, rate: 1, ...storedFifty })
    expect(await stored(plain.id)).toMatchObject({
      amount: -90_000,
      rate: 1,
      original_amount: null,
      original_currency: null,
    })
  })

  it('is returned with the transaction, by month and by id', async () => {
    const { id } = await addTransaction(draft(fifty))

    const row = { id, originalAmount: -5000, originalCurrency: 'USD' }
    expect(await compiled(transactionsOfMonthQuery('2026-12'))).toMatchObject([row])
    expect(await compiled(transactionsByIdsQuery([id]))).toMatchObject([row])
  })

  const refusals: [string, Record<string, unknown>, string][] = [
    ['no currency', { originalAmount: 5000, originalCurrency: null }, 'both its number and its'],
    ['no number', { originalAmount: null, originalCurrency: 'USD' }, 'both its number and its'],
    ['a zero', { originalAmount: 0, originalCurrency: 'USD' }, 'is more than zero.'],
    ['a sign', { originalAmount: -5000, originalCurrency: 'USD' }, 'is more than zero.'],
    ['an unknown currency', { originalAmount: 5000, originalCurrency: 'XYZ' }, 'No currency “XYZ”'],
    [
      'the currency of the wallet',
      { originalAmount: 5000, originalCurrency: 'TMT' },
      'The original amount cannot be in TMT, the currency of the wallet.',
    ],
  ]

  it.each(refusals)('is refused with %s, and nothing is added', async (_name, extra, reason) => {
    const failure = addTransaction(draft(extra))

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(reason)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each(refusals)('is refused with %s in a change, which stores nothing', async (...refusal) => {
    const [, change, reason] = refusal
    const { id } = await addTransaction(draft())
    const before = await stored(id)

    await expect(changeTransaction(id, change)).rejects.toThrow(reason)
    expect(await stored(id)).toEqual(before)
  })

  it('is set, kept by other changes, and cleared', async () => {
    const { id } = await addTransaction(draft())

    await changeTransaction(id, fifty)
    expect(await stored(id)).toMatchObject({ amount: -1500, rate: 1, ...storedFifty })
    await changeTransaction(id, { amount: 1600, note: 'gift' })
    expect(await stored(id)).toMatchObject({ amount: -1600, ...storedFifty })
    await changeTransaction(id, { originalAmount: null, originalCurrency: null })
    expect(await stored(id)).toMatchObject({
      amount: -1600,
      original_amount: null,
      original_currency: null,
    })
  })

  it('turns with the amount when the category is of the other kind, in both directions', async () => {
    const { id } = await addTransaction(draft(fifty))

    await changeTransaction(id, { categoryId: seed.income })
    expect(await stored(id)).toMatchObject({ amount: 1500, original_amount: 5000 })
    await changeTransaction(id, { categoryId: null })
    expect(await stored(id)).toMatchObject({ amount: -1500, original_amount: -5000 })
  })

  it('refuses a wallet in its own currency, and is not lost', async () => {
    const { id } = await addTransaction(draft(fifty))
    const before = await stored(id)

    await expect(changeTransaction(id, { walletId: seed.usdWallet })).rejects.toThrow(
      'The original amount cannot be in USD, the currency of the wallet.',
    )
    expect(await stored(id)).toEqual(before)
  })

  it('comes back when a deleted transaction is restored', async () => {
    const { id } = await addTransaction(draft(fifty))
    const before = await stored(id)

    await restoreTransaction(await deleteTransaction(id))
    expect(await stored(id)).toEqual(before)
    expect(before).toMatchObject(storedFifty)
  })
})

const refunded = (extra = {}) => addTransaction(draft({ refund: true, ...extra }))

describe('a refund', () => {
  const needsExpense = 'A refund needs an expense category.'

  it('is a plus amount in an expense category, with the price before discount on its side', async () => {
    const { id } = await refunded({ priceBeforeDiscount: 2100, note: 'expired' })

    expect(await stored(id)).toMatchObject({
      amount: 1500,
      price_before_discount: 2100,
      category_id: seed.expense,
      note: 'expired',
    })
  })

  it('raises the balance of the wallet', async () => {
    await addTransaction(draft({ amount: 5000 }))
    await refunded({ amount: 1200 })

    const wallets = await compiled(walletsQuery)
    expect(wallets.find(({ id }) => id === seed.tmtWallet)).toMatchObject({ balance: -3800 })
  })

  it('is told from spending and from income in the rows by month and by id', async () => {
    const back = await refunded()
    const out = await addTransaction(draft())
    const income = await addTransaction(draft({ categoryId: seed.income }))
    const none = await addTransaction(draft({ categoryId: null }))
    const ids = [back.id, out.id, income.id, none.id]

    for (const query of [transactionsOfMonthQuery('2026-12'), transactionsByIdsQuery(ids)]) {
      const rows = await compiled(query)
      expect(ids.map((id) => rows.find((row) => row.id === id)!.refund)).toEqual([1, 0, 0, 0])
    }
  })

  it.each([
    ['an income category', seed.income],
    ['no category', null],
  ])('is refused with %s', async (_name, categoryId) => {
    const failure = refunded({ categoryId })

    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(needsExpense)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each([
    ['amount', { amount: 1600 }, { amount: 1600 }],
    ['wallet', { walletId: seed.usdWallet }, { amount: 1500, wallet_id: seed.usdWallet }],
    ['date', { date: '2026-12-19' }, { amount: 1500, date: '2026-12-19' }],
    ['expense category', { categoryId: 'other' }, { amount: 1500, category_id: 'other' }],
  ])('stays a refund through a change of its %s', async (_name, change, after) => {
    await insertCategory('other', 'expense')
    await insertUsdRate(19.5, '2026-01-01')
    const { id } = await refunded({ priceBeforeDiscount: 2100 })

    await changeTransaction(id, change)

    expect(await stored(id)).toMatchObject({ price_before_discount: 2100, ...after })
  })

  it.each([
    ['an income category', seed.income],
    ['no category', null],
  ])('refuses a change to %s and changes nothing', async (_name, categoryId) => {
    const { id } = await refunded()
    const before = await stored(id)

    await expect(changeTransaction(id, { categoryId })).rejects.toThrow(needsExpense)
    expect(await stored(id)).toEqual(before)
  })

  it('can leave its category when the mark is cleared in the same change', async () => {
    const { id } = await refunded()

    await changeTransaction(id, { refund: false, categoryId: null })
    expect(await stored(id)).toMatchObject({ amount: -1500, category_id: null })
  })

  it('gives an original amount its side, added or changed', async () => {
    const original = { originalAmount: 5000, originalCurrency: 'USD' as const }
    const { id } = await refunded(original)
    expect(await stored(id)).toMatchObject({ amount: 1500, original_amount: 5000 })

    await changeTransaction(id, { note: 'returned' })
    expect(await stored(id)).toMatchObject({ amount: 1500, original_amount: 5000 })
    await changeTransaction(id, { refund: false })
    expect(await stored(id)).toMatchObject({ amount: -1500, original_amount: -5000 })
  })

  it('is made of a saved expense, and made an expense again', async () => {
    const { id } = await addTransaction(draft({ priceBeforeDiscount: 2100 }))

    await changeTransaction(id, { refund: true })
    expect(await stored(id)).toMatchObject({ amount: 1500, price_before_discount: 2100 })
    await changeTransaction(id, { refund: false })
    expect(await stored(id)).toMatchObject({ amount: -1500, price_before_discount: -2100 })
  })

  it('is not made of income, which stays as it is when told it is no refund', async () => {
    const { id } = await addTransaction(draft({ categoryId: seed.income }))

    await expect(changeTransaction(id, { refund: true })).rejects.toThrow(needsExpense)
    await changeTransaction(id, { refund: false })
    expect(await stored(id)).toMatchObject({ amount: 1500 })
  })
})

describe('the quantity', () => {
  beforeEach(async () => {
    for (const id of ['kg', 'g', 'pack', 'piece']) {
      await tx.execute('INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        id,
        'now',
        'now',
      ])
    }
  })

  const sizedPack = { quantity: 2000, unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'piece' }
  const storedPack = {
    quantity: 2000,
    unit_id: 'pack',
    size_quantity: 40_000,
    size_unit_id: 'piece',
  }

  it('is stored with its unit and size, and read back by month and by id', async () => {
    const row = await addTransaction(draft(sizedPack))

    expect(await stored(row.id)).toMatchObject({ ...storedPack, amount: -1500 })
    for (const query of [transactionsOfMonthQuery('2026-12'), transactionsByIdsQuery([row.id])]) {
      const { sql, parameters } = query.compile()
      expect(await tx.getAll(sql, [...parameters])).toMatchObject([sizedPack])
    }
  })

  it('is empty when none is given', async () => {
    const row = await addTransaction(draft())
    expect(await stored(row.id)).toMatchObject({
      quantity: null,
      unit_id: null,
      size_quantity: null,
      size_unit_id: null,
    })
  })

  it('needs no unit and no size', async () => {
    const row = await addTransaction(draft({ quantity: 3000 }))
    expect(await stored(row.id)).toMatchObject({ quantity: 3000, unit_id: null })
  })

  const refusals: [string, Record<string, unknown>, string][] = [
    ['a zero quantity', { quantity: 0 }, 'A quantity is more than zero.'],
    ['a unit with no quantity', { quantity: null, unitId: 'kg' }, 'A unit needs a quantity.'],
    ['a size on a measure', { ...sizedPack, unitId: 'kg' }, 'A size needs a counted unit'],
    ['a size with no unit', { ...sizedPack, unitId: null }, 'A size needs a counted unit'],
    ['a size with no number', { ...sizedPack, sizeQuantity: null }, 'both its number and its unit'],
    ['a size with no unit of its own', { ...sizedPack, sizeUnitId: null }, 'both its number'],
    ['a zero size', { ...sizedPack, sizeQuantity: 0 }, 'A size is more than zero.'],
    ['an unknown unit', { quantity: 1000, unitId: 'gone' }, 'The unit no longer exists'],
    [
      'an unknown unit of the size',
      { ...sizedPack, sizeUnitId: 'gone' },
      'The unit of the size no longer exists',
    ],
  ]

  it.each(refusals)('refuses to add %s', async (_name, extra, reason) => {
    const failure = addTransaction(draft(extra))
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(reason)
    expect(await tx.getAll('SELECT id FROM transactions')).toEqual([])
  })

  it.each(refusals)('refuses to change a transaction to %s', async (_name, change, reason) => {
    const row = await addTransaction(draft(sizedPack))

    await expect(changeTransaction(row.id, change)).rejects.toThrow(reason)
    expect(await stored(row.id)).toEqual(row)
  })

  it('stays when any other field changes, and leaves the amount alone when it changes', async () => {
    await insertItem('potato')
    const row = await addTransaction(draft(sizedPack))

    await changeTransaction(row.id, { amount: 900 })
    await changeTransaction(row.id, { itemId: 'potato', note: 'fixed', categoryId: null })
    expect(await stored(row.id)).toMatchObject({ ...storedPack, amount: -900 })

    await changeTransaction(row.id, { quantity: 3000 })
    expect(await stored(row.id)).toMatchObject({ ...storedPack, quantity: 3000, amount: -900 })
  })

  it('is cleared with its unit and size', async () => {
    const row = await addTransaction(draft(sizedPack))

    await changeTransaction(row.id, {
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
    })
    expect(await stored(row.id)).toMatchObject({ quantity: null, unit_id: null })
  })

  it('comes back when a deleted transaction is restored', async () => {
    const row = await addTransaction(draft(sizedPack))

    await restoreTransaction(await deleteTransaction(row.id))
    expect(await stored(row.id)).toEqual(row)
  })

  it.each(['pack', 'piece'])('refuses to restore when the unit %s is gone', async (id) => {
    const row = await addTransaction(draft(sizedPack))
    const deleted = await deleteTransaction(row.id)
    await tx.execute('DELETE FROM units WHERE id = ?', [id])

    await expect(restoreTransaction(deleted)).rejects.toThrow('no longer exists')
    expect(await stored(row.id)).toBeNull()
  })

  it('gives each item the unit of its newest transaction that has one', async () => {
    await insertItem('potato')
    await insertItem('bread')
    const times = ['2026-12-01', '2026-12-02', '2026-12-03']
    for (const [index, quantity] of [
      { quantity: 500_000, unitId: 'g' },
      { quantity: 1000, unitId: 'kg' },
      { quantity: 3000 },
    ].entries()) {
      const { id } = await addTransaction(draft({ itemId: 'potato', ...quantity }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [times[index], id])
    }
    await addTransaction(draft({ itemId: 'bread', quantity: 2000 }))
    await addTransaction(draft({ quantity: 2000, unitId: 'pack' }))

    const { sql, parameters } = lastUnitOfItemsQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([{ itemId: 'potato', unitId: 'kg' }])
  })
})

const usualOfAriel = () =>
  tx.getOptional(
    'SELECT unit_id AS unitId, size_quantity AS sizeQuantity, size_unit_id AS sizeUnitId FROM products WHERE id = ?',
    ['ariel'],
  )

describe('the product', () => {
  beforeEach(async () => {
    for (const id of ['kg', 'pack', 'bottle']) {
      await tx.execute('INSERT INTO units (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        id,
        'now',
        'now',
      ])
    }
    await insertItem('powder')
    await insertItem('potato')
    await insertProduct('persil', { unitId: 'pack', sizeQuantity: 3000, sizeUnitId: 'kg' })
    await insertProduct('ariel')
  })

  async function insertProduct(
    id: string,
    { unitId = null, sizeQuantity = null, sizeUnitId = null }: Partial<Usual> = {},
  ) {
    await tx.execute(
      'INSERT INTO products (id, name, item_id, unit_id, size_quantity, size_unit_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, id, 'powder', unitId, sizeQuantity, sizeUnitId, 'now', 'now'],
    )
  }
  interface Usual {
    unitId: string | null
    sizeQuantity: number | null
    sizeUnitId: string | null
  }
  const noUsual = { unitId: null, sizeQuantity: null, sizeUnitId: null }

  it.each([null, 'potato', 'gone'])(
    'is stored with its own item when the draft names the item %s',
    async (itemId) => {
      const row = await addTransaction(draft({ productId: 'persil', itemId }))

      expect(await stored(row.id)).toMatchObject({ product_id: 'persil', item_id: 'powder' })
      for (const query of [transactionsOfMonthQuery('2026-12'), transactionsByIdsQuery([row.id])]) {
        const { sql, parameters } = query.compile()
        expect(await tx.getAll(sql, [...parameters])).toMatchObject([
          { productId: 'persil', itemId: 'powder' },
        ])
      }
    },
  )

  it('is empty when none is given, and refused when it is gone', async () => {
    const row = await addTransaction(draft({ itemId: 'potato' }))
    expect(await stored(row.id)).toMatchObject({ product_id: null, item_id: 'potato' })

    await expect(addTransaction(draft({ productId: 'gone' }))).rejects.toThrow(
      'The product no longer exists',
    )
    await expect(changeTransaction(row.id, { productId: 'gone' })).rejects.toThrow(
      'The product no longer exists',
    )
    expect(await stored(row.id)).toEqual(row)
  })

  it('brings its item when it is set by a change, and leaves it when it is cleared', async () => {
    const row = await addTransaction(draft({ itemId: 'potato' }))

    await changeTransaction(row.id, { productId: 'persil', itemId: 'potato' })
    expect(await stored(row.id)).toMatchObject({ product_id: 'persil', item_id: 'powder' })

    await changeTransaction(row.id, { productId: null })
    expect(await stored(row.id)).toMatchObject({ product_id: null, item_id: 'powder' })
  })

  it('goes when the item changes to another or is cleared, and stays with its own', async () => {
    const row = await addTransaction(draft({ productId: 'persil' }))

    await changeTransaction(row.id, { itemId: 'powder' })
    expect(await stored(row.id)).toMatchObject({ product_id: 'persil', item_id: 'powder' })
    await changeTransaction(row.id, { itemId: 'potato' })
    expect(await stored(row.id)).toMatchObject({ product_id: null, item_id: 'potato' })

    await changeTransaction(row.id, { productId: 'persil' })
    await changeTransaction(row.id, { itemId: null })
    expect(await stored(row.id)).toMatchObject({ product_id: null, item_id: null })
  })

  it('stays when any other field changes', async () => {
    const row = await addTransaction(draft({ productId: 'persil' }))

    await changeTransaction(row.id, { amount: 900, note: 'fixed', categoryId: null })
    expect(await stored(row.id)).toMatchObject({ product_id: 'persil', item_id: 'powder' })
  })

  it('comes back when a deleted transaction is restored, with the item it has now, unless it is gone', async () => {
    const row = await addTransaction(draft({ productId: 'persil' }))

    await restoreTransaction(await deleteTransaction(row.id))
    expect(await stored(row.id)).toEqual(row)

    const deleted = await deleteTransaction(row.id)
    await tx.execute('UPDATE products SET item_id = ? WHERE id = ?', ['potato', 'persil'])
    await restoreTransaction(deleted)
    expect(await stored(row.id)).toMatchObject({ product_id: 'persil', item_id: 'potato' })

    await deleteTransaction(row.id)
    await tx.execute('DELETE FROM products WHERE id = ?', ['persil'])
    await expect(restoreTransaction(deleted)).rejects.toThrow('The product no longer exists')
  })

  it('takes the unit and size of the first line that gives it one, and keeps them after', async () => {
    await addTransaction(draft({ productId: 'ariel' }))
    await addTransaction(draft({ productId: 'ariel', quantity: 1000 }))
    expect(await usualOfAriel()).toEqual(noUsual)

    const size = { sizeQuantity: 4000, sizeUnitId: 'kg' }
    await addTransaction(draft({ productId: 'ariel', quantity: 2000, unitId: 'pack', ...size }))
    expect(await usualOfAriel()).toEqual({ unitId: 'pack', ...size })

    await addTransaction(draft({ productId: 'ariel', quantity: 1000, unitId: 'bottle' }))
    expect(await usualOfAriel()).toEqual({ unitId: 'pack', ...size })
  })

  it('takes them from a change of the product or the unit, but not of another field', async () => {
    const row = await addTransaction(draft({ quantity: 1000, unitId: 'pack' }))
    await changeTransaction(row.id, { productId: 'ariel' })
    expect(await usualOfAriel()).toEqual({ ...noUsual, unitId: 'pack' })

    await tx.execute('UPDATE products SET unit_id = NULL WHERE id = ?', ['ariel'])
    await changeTransaction(row.id, { note: 'fixed' })
    expect(await usualOfAriel()).toEqual(noUsual)
    await changeTransaction(row.id, { unitId: 'bottle' })
    expect(await usualOfAriel()).toEqual({ ...noUsual, unitId: 'bottle' })
  })

  it('takes no unit that was filled in and not typed', async () => {
    const filled = { quantity: 2000, unitId: 'kg', unitFilled: true }
    const row = await addTransaction(draft({ productId: 'ariel', ...filled }))
    expect(await stored(row.id)).toMatchObject({ product_id: 'ariel', unit_id: 'kg' })
    expect(await usualOfAriel()).toEqual(noUsual)
  })

  it('takes no filled-in unit from a change of a saved row, and a typed one with its size', async () => {
    const row = await addTransaction(draft({ productId: 'ariel', quantity: 2000 }))

    await changeTransaction(row.id, { itemId: 'powder', unitId: 'kg', unitFilled: true })
    expect(await stored(row.id)).toMatchObject({ product_id: 'ariel', unit_id: 'kg' })
    expect(await usualOfAriel()).toEqual(noUsual)

    const size = { sizeQuantity: 4000, sizeUnitId: 'kg' }
    await changeTransaction(row.id, { unitId: 'pack', ...size })
    expect(await usualOfAriel()).toEqual({ unitId: 'pack', ...size })

    await changeTransaction(row.id, { unitId: 'bottle' })
    expect(await usualOfAriel()).toEqual({ unitId: 'pack', ...size })
  })

  it('takes nothing from a line that is refused', async () => {
    const refused = draft({ productId: 'ariel', quantity: 1000, unitId: 'pack', sizeQuantity: 1 })
    await expect(addTransaction(refused)).rejects.toThrow(IntegrityError)
    expect(await usualOfAriel()).toEqual(noUsual)
  })

  it('has the category of its newest transaction that has one', async () => {
    await insertCategory('category-food', 'expense')
    for (const [day, categoryId, productId] of [
      ['01', seed.expense, 'persil'],
      ['02', 'category-food', 'persil'],
      ['03', null, 'persil'],
      ['04', seed.expense, null],
    ] as const) {
      const { id } = await addTransaction(draft({ categoryId, productId, itemId: 'powder' }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [day, id])
    }

    const { sql, parameters } = lastCategoryOfProductsQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([
      { productId: 'persil', categoryId: 'category-food' },
    ])
  })
})

const purchases = async (itemId: string, productId: string | null) => {
  const { sql, parameters } = purchasesQuery(itemId, productId).compile()
  return tx.getAll<{ amount: number }>(sql, [...parameters])
}
const purchasedAmounts = async (itemId: string, productId: string | null) => {
  const rows = await purchases(itemId, productId)
  return rows.map(({ amount }) => amount)
}

describe('the purchases of an item or a product', () => {
  beforeEach(async () => {
    await insertItem('powder')
    await insertItem('bread')
    for (const id of ['persil', 'ariel']) {
      await tx.execute(
        'INSERT INTO products (id, name, item_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [id, id, 'powder', 'now', 'now'],
      )
    }
  })

  it('are those of the item with no product, or of the one product', async () => {
    const bought = { itemId: 'powder', quantity: 1000 }
    await addTransaction(draft({ ...bought, amount: 1 }))
    await addTransaction(draft({ ...bought, amount: 2, productId: 'persil' }))
    await addTransaction(draft({ ...bought, amount: 3, productId: 'ariel' }))
    await addTransaction(draft({ ...bought, amount: 4, itemId: 'bread' }))

    expect(await purchasedAmounts('powder', null)).toEqual([-1])
    expect(await purchasedAmounts('powder', 'persil')).toEqual([-2])
    expect(await purchasedAmounts('bread', null)).toEqual([-4])
  })

  it('leave out money in and lines with no quantity', async () => {
    await addTransaction(draft({ itemId: 'powder', quantity: 1000, categoryId: seed.income }))
    await addTransaction(draft({ itemId: 'powder' }))
    await addTransaction(draft({ itemId: 'powder', quantity: 1000, amount: 7 }))

    expect(await purchasedAmounts('powder', null)).toEqual([-7])
  })

  it('come newest first, by date and then by creation time', async () => {
    for (const [amount, date, time] of [
      [1, '2026-12-02', '2026-12-10T10:00:00.000Z'],
      [2, '2026-12-12', '2026-12-12T10:00:00.000Z'],
      [3, '2026-12-12', '2026-12-12T11:00:00.000Z'],
      [4, '2026-12-01', '2026-12-13T10:00:00.000Z'],
    ] as const) {
      const { id } = await addTransaction(draft({ itemId: 'powder', quantity: 1000, amount, date }))
      await tx.execute('UPDATE transactions SET created_at = ? WHERE id = ?', [time, id])
    }

    expect(await purchasedAmounts('powder', null)).toEqual([-3, -2, -1, -4])
  })

  it('have the currency of their wallet, the quantity, the shop and the date', async () => {
    await insertShop()
    await insertUsdRate(3.5, '2026-01-01')
    const row = await addTransaction(
      draft({ itemId: 'powder', quantity: 2000, walletId: seed.usdWallet, shopId: 'ak-gaya' }),
    )

    expect(await purchases('powder', null)).toEqual([
      {
        itemId: 'powder',
        productId: null,
        amount: -1500,
        currency: 'USD',
        quantity: 2000,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
        shopId: 'ak-gaya',
        date: '2026-12-18',
        createdAt: row.created_at,
      },
    ])
  })
})

describe('deleting and restoring a transaction', () => {
  it('deletes the row and returns it, and restore puts back the same row', async () => {
    await insertItem('potato')
    const row = await addTransaction(draft({ itemId: 'potato', note: 'x' }))
    const before = await stored(row.id)

    const deleted = await deleteTransaction(row.id)
    expect(deleted.row).toEqual(before)
    expect(await stored(row.id)).toBeNull()

    await restoreTransaction(deleted)
    expect(await stored(row.id)).toEqual(before)
  })

  it('deletes its people links with it, and restore brings them back with their ids', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    const row = await addTransaction(draft({ personIds: ['wife', 'son'] }))
    const before = await links(row.id)

    const deleted = await deleteTransaction(row.id)
    expect(await links(row.id)).toEqual([])

    await restoreTransaction(deleted)
    expect(new Set(await links(row.id))).toEqual(new Set(before))
  })

  it('leaves the links of other transactions alone', async () => {
    await insertPerson('wife')
    const kept = await addTransaction(draft({ personIds: ['wife'] }))
    const gone = await addTransaction(draft({ personIds: ['wife'] }))

    await deleteTransaction(gone.id)
    expect(await peopleOf(kept.id)).toEqual(['wife'])
  })

  it('refuses to restore, naming the person, when one was deleted since', async () => {
    await insertPerson('wife')
    await insertPerson('son')
    const row = await addTransaction(draft({ personIds: ['wife', 'son'] }))
    const deleted = await deleteTransaction(row.id)
    await tx.execute('DELETE FROM people WHERE id = ?', ['son'])

    const failure = restoreTransaction(deleted)
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The person no longer exists')
    expect(await stored(row.id)).toBeNull()
    expect(await links(row.id)).toEqual([])
  })

  it('restores the event and the shop with the row', async () => {
    await insertEvent()
    await insertShop()
    const row = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))
    const before = await stored(row.id)

    const deleted = await deleteTransaction(row.id)
    await restoreTransaction(deleted)

    expect(await stored(row.id)).toEqual(before)
  })

  it.each([
    ['event', 'DELETE FROM events WHERE id = ?', 'ramadan', 'The event no longer exists'],
    ['shop', 'DELETE FROM shops WHERE id = ?', 'ak-gaya', 'The shop no longer exists'],
  ])(
    'refuses to restore, naming the %s, when it was deleted since',
    async (_name, sql, id, message) => {
      await insertEvent()
      await insertShop()
      const row = await addTransaction(draft({ eventId: 'ramadan', shopId: 'ak-gaya' }))
      const deleted = await deleteTransaction(row.id)
      await tx.execute(sql, [id])

      const failure = restoreTransaction(deleted)
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow(message)
      expect(await stored(row.id)).toBeNull()
    },
  )

  it('deletes its tag links with it, and restore brings them back with their ids', async () => {
    await insertTag('home-ag')
    await insertTag('gift')
    const row = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))
    const before = await tagLinks(row.id)

    const deleted = await deleteTransaction(row.id)
    expect(await tagLinks(row.id)).toEqual([])

    await restoreTransaction(deleted)
    expect(new Set(await tagLinks(row.id))).toEqual(new Set(before))
  })

  it('leaves the tag links of other transactions alone', async () => {
    await insertTag('gift')
    const kept = await addTransaction(draft({ tagIds: ['gift'] }))
    const gone = await addTransaction(draft({ tagIds: ['gift'] }))

    await deleteTransaction(gone.id)
    expect(await tagsOf(kept.id)).toEqual(['gift'])
  })

  it('refuses to restore, naming the tag, when one was deleted since', async () => {
    await insertTag('home-ag')
    await insertTag('gift')
    const row = await addTransaction(draft({ tagIds: ['home-ag', 'gift'] }))
    const deleted = await deleteTransaction(row.id)
    await tx.execute('DELETE FROM tags WHERE id = ?', ['gift'])

    const failure = restoreTransaction(deleted)
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('The tag no longer exists')
    expect(await stored(row.id)).toBeNull()
    expect(await tagLinks(row.id)).toEqual([])
  })

  it('refuses to delete a transaction that is gone', async () => {
    await expect(deleteTransaction('nowhere')).rejects.toThrow(IntegrityError)
  })

  it.each([
    ['wallet', 'DELETE FROM wallets WHERE id = ?', seed.tmtWallet, 'wallet'],
    ['category', 'DELETE FROM categories WHERE id = ?', seed.expense, 'category'],
    ['item', 'DELETE FROM items WHERE id = ?', 'potato', 'item'],
    ['archived wallet', 'UPDATE wallets SET archived = 1 WHERE id = ?', seed.tmtWallet, 'archived'],
    [
      'archived category',
      'UPDATE categories SET archived = 1 WHERE id = ?',
      seed.expense,
      'archived',
    ],
  ])('refuses to restore when its %s has gone since', async (_name, sql, id, word) => {
    await insertItem('potato')
    const row = await addTransaction(draft({ itemId: 'potato' }))
    const deleted = await deleteTransaction(row.id)
    await tx.execute(sql, [id])

    const failure = restoreTransaction(deleted)
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow(word)
    expect(await stored(row.id)).toBeNull()
  })

  it('restores a transaction with no category and no item', async () => {
    const row = await addTransaction(draft({ categoryId: null }))
    const deleted = await deleteTransaction(row.id)

    await restoreTransaction(deleted)
    expect(await stored(row.id)).toMatchObject({ category_id: null, to_finish: 1 })
  })
})
