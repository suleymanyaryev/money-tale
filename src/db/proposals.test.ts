import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewName } from '@/shared/names/new-name'
import { latestVersion, restoreBackup, takeBackupData } from './backup'
import { readCsvRows } from './find'
import { mergeItem } from './items'
import { deleteMany, restoreMany } from './many-transactions'
import type { WriteTx } from './migrations'
import {
  acceptProposal,
  printedTextsQuery,
  readOtherLists,
  readScanLists,
  sameReceiptQuery,
  type ProposedRow,
} from './proposals'
import type { ReceiptHeader } from './receipt-rows'
import {
  addReceiptLine,
  addToReceipt,
  openReceiptQuery,
  startReceipt,
  takeOutOfReceipt,
  undoAddToReceipt,
  undoTakeOut,
} from './receipts'
import { mergeShop } from './shops'
import { testDb } from './test-db'
import { transactionsByIdsQuery } from './transaction-queries'
import { addTransaction, changeTransaction } from './transactions'
import { addTransfer } from './transfers'
import { countWallet } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute("INSERT INTO data_settings (id, value) VALUES ('main_currency', 'TMT')")
  for (const [id, currency] of [
    ['cash', 'TMT'],
    ['card', 'TMT'],
    ['dollars', 'USD'],
  ]) {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, 'now', 'now')",
      [id, id, currency],
    )
  }
  for (const [id, kind] of [
    ['food', 'expense'],
    ['salary', 'income'],
    ['transfer', null],
    ['correction', null],
  ]) {
    await tx.execute(
      "INSERT INTO categories (id, name, kind, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, 'car', 'blue', 0, 'now', 'now')",
      [id, id, kind],
    )
  }
  for (const [table, ids] of [
    ['shops', ['ak-gaya', 'bereket']],
    ['people', ['wife', 'son']],
    ['tags', ['home-ag', 'work']],
    ['events', ['ramadan', 'wedding']],
    ['items', ['potato', 'milk', 'tea']],
    ['units', ['kg', 'pack', 'piece']],
  ] as const) {
    for (const id of ids) {
      await tx.execute(
        `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, 'now', 'now')`,
        [id, id],
      )
    }
  }
  await tx.execute(
    "INSERT INTO products (id, name, item_id, created_at, updated_at) VALUES ('ahmad', 'Ahmad', 'tea', 'now', 'now')",
  )
  for (const [id, rate, start] of [
    ['old', 19, '2026-12-01'],
    ['new', 20, '2026-12-11'],
  ]) {
    await tx.execute(
      "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, 'USD', ?, ?, 'now', 'now')",
      [id, rate, start],
    )
  }
})

const header: ReceiptHeader = {
  date: '2026-12-10',
  walletId: 'cash',
  shopId: 'ak-gaya',
  eventId: null,
  personIds: [],
  tagIds: [],
  note: '',
  printedTotal: null,
}

const row = (extra: Partial<ProposedRow> = {}): ProposedRow => ({
  amount: 1500,
  categoryId: 'food',
  itemId: 'potato',
  note: '',
  toFinish: false,
  printedText: 'KARTOSKA 1KG',
  ...extra,
})

const newName = (list: NewName['list'], name: string): NewName => ({
  list,
  name,
  id: `new:${name}`,
})

const typed = {
  date: header.date,
  walletId: 'cash',
  amount: 700,
  categoryId: 'food',
  itemId: null,
  personIds: [],
  eventId: null,
  shopId: null,
  tagIds: [],
  note: '',
  toFinish: false,
}

function rowsOf<T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}
const all = (table: string, order = 'id') =>
  tx.getAll<Record<string, unknown>>(`SELECT * FROM ${table} ORDER BY ${order}`)
const stored = () => all('transactions', 'position')
const columnOf = async (table: string, column: string, order?: string) => {
  const rows = await all(table, order)
  return rows.map((found) => found[column])
}
const printedTexts = () => columnOf('transactions', 'printed_text', 'position')
const linked = (table: string, column: string) => columnOf(table, column, column)

const named = async (table: 'shops' | 'items', name: string) => {
  const rows = await all(table)
  return rows.find((found) => found.name === name)!
}

/** Every table that accepting writes, to see that a refusal left nothing. */
const everything = async () => ({
  receipts: await all('receipts'),
  transactions: await all('transactions'),
  shops: await all('shops'),
  items: await all('items'),
  products: await all('products'),
  settings: await all('settings'),
  receiptPeople: await all('receipt_people'),
  receiptTags: await all('receipt_tags'),
  people: await all('transaction_people'),
  tags: await all('transaction_tags'),
})

describe('accepting a proposal', () => {
  it('saves the receipt with its rows in order, their printed texts and the new names', async () => {
    const id = await acceptProposal(
      {
        ...header,
        shopId: 'new:Altyn',
        note: 'by card',
        printedTotal: 3500,
        newNames: [newName('shop', 'Altyn')],
      },
      [
        row(),
        row({
          amount: 1200,
          itemId: 'new:SUYT',
          printedText: 'SUYT',
          newNames: [newName('item', 'SUYT')],
        }),
        row({ amount: 800, itemId: 'milk', printedText: null }),
      ],
    )

    const shop = await named('shops', 'Altyn')
    const item = await named('items', 'SUYT')
    expect(await all('receipts')).toMatchObject([
      {
        id,
        date: '2026-12-10',
        wallet_id: 'cash',
        shop_id: shop.id,
        note: 'by card',
        printed_total: 3500,
      },
    ])
    const inReceipt = {
      receipt_id: id,
      date: '2026-12-10',
      shop_id: shop.id,
      wallet_id: 'cash',
      to_finish: 0,
    }
    expect(await stored()).toMatchObject([
      {
        ...inReceipt,
        position: 1,
        amount: -1500,
        item_id: 'potato',
        printed_text: 'KARTOSKA 1KG',
      },
      { ...inReceipt, position: 2, amount: -1200, item_id: item.id, printed_text: 'SUYT' },
      { ...inReceipt, position: 3, amount: -800, item_id: 'milk', printed_text: null },
    ])
    expect(await stored()).toHaveLength(3)
  })

  it('makes it the open receipt, in place of the one that was open', async () => {
    await startReceipt({ ...header, shopId: 'bereket' })
    await addReceiptLine(typed)

    const id = await acceptProposal(header, [row()])

    expect(await rowsOf(openReceiptQuery)).toMatchObject([{ id, shopId: 'ak-gaya' }])
    expect(await all('receipts')).toHaveLength(2)
    expect(await addReceiptLine(typed)).toMatchObject({ receipt_id: id, position: 2 })
  })

  it('saves the event, people and tags of the header, also on each row without its own', async () => {
    await acceptProposal(
      { ...header, eventId: 'ramadan', personIds: ['son', 'wife'], tagIds: ['home-ag'] },
      [
        row(),
        row({ walletId: 'card', eventId: null, personIds: [], tagIds: ['work'], printedText: 'B' }),
      ],
    )

    expect(await all('receipts')).toMatchObject([{ event_id: 'ramadan' }])
    expect(await linked('receipt_people', 'person_id')).toEqual(['son', 'wife'])
    expect(await linked('receipt_tags', 'tag_id')).toEqual(['home-ag'])
    const ids = (await columnOf('transactions', 'id')) as string[]
    const lines = transactionsByIdsQuery(ids).orderBy('position')
    const [plain, own] = await rowsOf<Record<string, unknown>>(lines)
    expect(plain).toMatchObject({
      walletId: 'cash',
      eventId: 'ramadan',
      personIds: '["son","wife"]',
      tagIds: '["home-ag"]',
    })
    expect(own).toMatchObject({
      walletId: 'card',
      eventId: null,
      personIds: '[]',
      tagIds: '["work"]',
    })
  })

  it('saves only a row with no category as "to finish"', async () => {
    await acceptProposal(header, [
      row({ categoryId: null }),
      row({ itemId: null }),
      row({ categoryId: null, itemId: null }),
    ])
    expect(await stored()).toMatchObject([
      { to_finish: 1, category_id: null, item_id: 'potato', amount: -1500 },
      { to_finish: 0, category_id: 'food', item_id: null, quantity: null, unit_id: null },
      { to_finish: 1, category_id: null, item_id: null },
    ])
  })

  it('takes the rate of the date of the receipt and the sign of the category', async () => {
    await acceptProposal(header, [
      row({ walletId: 'dollars', priceBeforeDiscount: 2000 }),
      row({ categoryId: 'salary' }),
      row({ refund: true }),
    ])
    expect(await stored()).toMatchObject([
      { rate: 19, rate_typed: 0, amount: -1500, price_before_discount: -2000 },
      { rate: 1, amount: 1500 },
      { rate: 1, amount: 1500 },
    ])
  })

  it('drops the unit and size of a row with no quantity, and gives no product its usual unit', async () => {
    const size = { unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'piece' }
    await acceptProposal(header, [
      row({ productId: 'ahmad', ...size }),
      row({ productId: 'ahmad', quantity: 2000, ...size }),
    ])
    expect(await stored()).toMatchObject([
      {
        item_id: 'tea',
        product_id: 'ahmad',
        quantity: null,
        unit_id: null,
        size_quantity: null,
        size_unit_id: null,
      },
      { quantity: 2000, unit_id: 'pack', size_quantity: 40_000, size_unit_id: 'piece' },
    ])
    expect(await all('products')).toMatchObject([{ id: 'ahmad', unit_id: null }])
  })

  it('uses a name that exists by now, and makes one that two rows have only once', async () => {
    const twice = { itemId: 'new:Nan', newNames: [newName('item', 'Nan')] }
    await acceptProposal(
      { ...header, shopId: 'new:BEREKET', newNames: [newName('shop', 'BEREKET')] },
      [
        row(twice),
        row({ itemId: 'other', newNames: [{ list: 'item', name: 'NAN', id: 'other' }] }),
        row({ itemId: 'new:Milk', newNames: [newName('item', 'Milk')] }),
      ],
    )
    const [first, second, third] = await stored()
    expect(first).toMatchObject({ shop_id: 'bereket' })
    expect(second!.item_id).toBe(first!.item_id)
    expect(third!.item_id).toBe('milk')
    expect(await all('shops')).toHaveLength(2)
    expect(await all('items')).toHaveLength(4)
  })
})

const gone = (what: string) => `${what} no longer exists. It may have been deleted in another tab.`

describe('a proposal that is refused', () => {
  /** The rows before the refused one make a shop and an item, which have to go again. */
  async function refuses(
    reason: string,
    refused: Partial<ProposedRow>,
    head: Partial<ReceiptHeader> = {},
  ) {
    await startReceipt({ ...header, shopId: 'bereket' })
    const before = await everything()
    const accepting = acceptProposal(
      {
        ...header,
        shopId: 'new:Altyn',
        personIds: ['son'],
        tagIds: ['work'],
        newNames: [newName('shop', 'Altyn')],
        ...head,
      },
      [row({ itemId: 'new:SUYT', newNames: [newName('item', 'SUYT')] }), row(refused)],
    )
    await expect(accepting).rejects.toThrow(reason)
    expect(await everything()).toEqual(before)
  }

  it.each<[string, Partial<ProposedRow>]>([
    ['The item', { itemId: 'gone' }],
    ['The product', { productId: 'gone' }],
    ['The category', { categoryId: 'gone' }],
    ['The unit', { quantity: 1000, unitId: 'gone' }],
    ['The wallet', { walletId: 'gone' }],
  ])('leaves nothing when it is gone: %s', async (what, refused) => {
    await refuses(gone(what), refused)
  })

  it.each<[string, Partial<ReceiptHeader>]>([
    ['The shop', { shopId: 'gone' }],
    ['The wallet', { walletId: 'gone' }],
    ['The event', { eventId: 'gone' }],
    ['The person', { personIds: ['gone'] }],
    ['The tag', { tagIds: ['gone'] }],
  ])('leaves nothing when it is gone from the header: %s', async (what, head) => {
    await refuses(gone(what), {}, head)
  })

  it.each<[string, string, Partial<ProposedRow>]>([
    ['wallets', 'card', { walletId: 'card' }],
    ['categories', 'salary', { categoryId: 'salary' }],
  ])('leaves nothing when a row has one archived since: %s', async (table, id, refused) => {
    await tx.execute(`UPDATE ${table} SET archived = 1 WHERE id = ?`, [id])
    await refuses(`“${id}” is archived. Bring it back to use it.`, refused)
  })

  it('leaves nothing when the wallet of the header was archived, also if every row has its own', async () => {
    await tx.execute("UPDATE wallets SET archived = 1 WHERE id = 'cash'")
    const before = await everything()
    await expect(acceptProposal(header, [row({ walletId: 'card' })])).rejects.toThrow(
      '“cash” is archived. Bring it back to use it.',
    )
    expect(await everything()).toEqual(before)
  })

  it('leaves nothing when a new item name is the name of a product by now', async () => {
    await refuses('A product already has this name.', {
      itemId: 'new:AHMAD',
      newNames: [newName('item', 'AHMAD')],
    })
  })

  it('leaves nothing when a price before discount is not more than the amount', async () => {
    await refuses('the price before discount must be more than the amount', {
      priceBeforeDiscount: 1500,
    })
  })

  it('leaves nothing when a row has no amount', async () => {
    await refuses('a transaction needs an amount', { amount: 0 })
  })

  it('makes no receipt without rows', async () => {
    const before = await everything()
    await expect(acceptProposal(header, [])).rejects.toThrow('A receipt needs at least one row.')
    expect(await everything()).toEqual(before)
  })
})

const textsOf = (shopId: string) =>
  rowsOf<{ printedText: string; itemId: string }>(printedTextsQuery(shopId))

/** Entering times are only a millisecond apart, or none. */
const enteredAt = (receiptId: string, time: string) =>
  tx.execute('UPDATE transactions SET created_at = ? WHERE receipt_id = ?', [time, receiptId])

describe('the printed texts of a shop', () => {
  it('come newest first, each with what its newest transaction has', async () => {
    const newest = await acceptProposal(header, [
      row({
        productId: 'ahmad',
        quantity: 1000,
        unitId: 'pack',
        sizeQuantity: 40_000,
        sizeUnitId: 'piece',
        printedText: 'CAY',
      }),
    ])
    const older = await acceptProposal(header, [
      row({ printedText: 'CAY', itemId: 'milk' }),
      row({ printedText: 'SUYT', itemId: 'milk', categoryId: null }),
    ])
    await enteredAt(newest, '2026-12-12T10:00:00.000Z')
    await enteredAt(older, '2026-12-11T10:00:00.000Z')

    expect(await textsOf('ak-gaya')).toEqual([
      {
        printedText: 'CAY',
        itemId: 'tea',
        productId: 'ahmad',
        categoryId: 'food',
        unitId: 'pack',
        sizeQuantity: 40_000,
        sizeUnitId: 'piece',
      },
      {
        printedText: 'SUYT',
        itemId: 'milk',
        productId: null,
        categoryId: null,
        unitId: null,
        sizeQuantity: null,
        sizeUnitId: null,
      },
    ])
  })

  it('take the later row of one receipt that has a text twice', async () => {
    const id = await acceptProposal(header, [row(), row({ itemId: 'milk' })])
    await enteredAt(id, '2026-12-12T10:00:00.000Z')
    expect(await textsOf('ak-gaya')).toMatchObject([{ itemId: 'milk' }])
  })

  it('are not those of another shop, nor of a transaction without one', async () => {
    await acceptProposal({ ...header, shopId: 'bereket' }, [row()])
    await addTransaction({ ...typed, shopId: 'ak-gaya' })
    expect(await textsOf('ak-gaya')).toEqual([])
    expect(await textsOf('bereket')).toHaveLength(1)
  })
})

describe('a saved receipt with the same shop, date and printed total', () => {
  const paper = { shopId: 'ak-gaya', date: '2026-12-10', printedTotal: 3500 }

  it('is found', async () => {
    const id = await acceptProposal({ ...header, printedTotal: 3500 }, [row()])
    expect(await rowsOf(sameReceiptQuery(paper))).toEqual([{ id }])
  })

  it.each([{ shopId: 'bereket' }, { date: '2026-12-11' }, { printedTotal: 3501 }])(
    'is not one that differs: %o',
    async (difference) => {
      await acceptProposal({ ...header, printedTotal: 3500 }, [row()])
      expect(await rowsOf(sameReceiptQuery({ ...paper, ...difference }))).toEqual([])
    },
  )

  it('is never one with no printed total', async () => {
    await acceptProposal(header, [row()])
    expect(await rowsOf(sameReceiptQuery(paper))).toEqual([])
  })
})

const accepted = async () => {
  await acceptProposal(header, [row()])
  const [line] = await stored()
  return line!.id as string
}

describe('the printed text of a transaction', () => {
  it('stays when the transaction is changed, deleted and restored', async () => {
    const id = await accepted()
    await changeTransaction(id, { itemId: 'milk', amount: 900 })
    const deleted = await deleteMany([id])
    expect(await stored()).toEqual([])
    await restoreMany(deleted)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])
  })

  it('stays when it is taken out of its receipt and added in, and when both are undone', async () => {
    const id = await accepted()
    const taken = await takeOutOfReceipt(id)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])
    await undoTakeOut(taken)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])

    await takeOutOfReceipt(id)
    const added = await addToReceipt(id)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])
    await undoAddToReceipt(added)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])
  })

  it('stays when its item and its shop are merged, and is then a text of the kept shop', async () => {
    await accepted()
    await mergeItem('potato', 'milk')
    await mergeShop('ak-gaya', 'bereket')
    expect(await rowsOf(printedTextsQuery('bereket'))).toMatchObject([
      { printedText: 'KARTOSKA 1KG', itemId: 'milk' },
    ])
  })

  it('is empty on a typed line, a transfer and a correction', async () => {
    await startReceipt(header)
    await addReceiptLine(typed)
    await addTransaction(typed)
    await addTransfer({
      date: header.date,
      fromWalletId: 'cash',
      toWalletId: 'card',
      amountOut: 500,
      tagIds: [],
      note: '',
    })
    await countWallet({ walletId: 'cash', counted: 100, date: header.date })
    expect(await printedTexts()).toEqual([null, null, null, null, null])
  })

  it('is in no CSV file and in no row of the screens', async () => {
    const id = await accepted()
    const onScreen = await rowsOf(transactionsByIdsQuery([id]))
    expect(onScreen).toHaveLength(1)
    expect(JSON.stringify(onScreen)).not.toContain('KARTOSKA')
    const csv = await readCsvRows([{ field: 'wallet', value: 'cash' }])
    expect(csv).toHaveLength(1)
    expect(JSON.stringify(csv)).not.toContain('KARTOSKA')
  })

  it('is in a backup, and is empty after restoring one made before it', async () => {
    await accepted()
    const { tables } = await takeBackupData()
    const backup = { databaseVersion: latestVersion, createdAt: '2026-12-20T18:04:11.482Z', tables }

    await tx.execute('DELETE FROM transactions')
    await restoreBackup(backup)
    expect(await printedTexts()).toEqual(['KARTOSKA 1KG'])

    const before = structuredClone(tables.transactions!)
    for (const line of before) {
      delete line.printed_text
    }
    await restoreBackup({ ...backup, tables: { ...tables, transactions: before } })
    expect(await stored()).toMatchObject([{ item_id: 'potato', printed_text: null }])
  })
})

it('reads the lists of a scan, archived categories too', async () => {
  await tx.execute("UPDATE categories SET archived = 1 WHERE id = 'salary'")
  const { categories, shops, items, products, units } = await readScanLists()

  expect(shops.map(({ id }) => id)).toEqual(expect.arrayContaining(['ak-gaya', 'bereket']))
  expect(categories.find(({ id }) => id === 'salary')).toMatchObject({
    name: 'salary',
    kind: 'income',
    parentId: null,
    archived: 1,
  })
  expect([items, products, units].every((list) => Array.isArray(list))).toBe(true)
})

it('reads the other lists that a proposal names', async () => {
  const { people, events, tags, wallets } = await readOtherLists()

  expect(people.map(({ id }) => id)).toEqual(expect.arrayContaining(['son', 'wife']))
  expect(events.map(({ id }) => id)).toEqual(expect.arrayContaining(['ramadan', 'wedding']))
  expect(tags.map(({ id }) => id)).toEqual(expect.arrayContaining(['home-ag', 'work']))
  expect(wallets).toContainEqual({ id: 'dollars', currency: 'USD' })
})
