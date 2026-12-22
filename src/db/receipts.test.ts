import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WriteTx } from './migrations'
import {
  addReceiptLine,
  changeReceiptHeader,
  closeReceipt,
  continueReceipt,
  linesOfReceiptsQuery,
  discountReceipt,
  openReceiptQuery,
  receiptLinesQuery,
  receiptsByIdsQuery,
  startReceipt,
  undoDiscount,
  type DiscountableLine,
  type ReceiptHeader,
} from './receipts'
import { testDb } from './test-db'
import { changeTransaction, deleteTransaction, restoreTransaction } from './transactions'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  for (const [id, currency, archived] of [
    ['cash', 'TMT', 0],
    ['card', 'TMT', 0],
    ['dollars', 'USD', 0],
    ['old', 'TMT', 1],
  ]) {
    await tx.execute(
      'INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, ?, ?, ?)',
      [id, id, currency, archived, 'now', 'now'],
    )
  }
  for (const [table, ids] of [
    ['shops', ['ak-gaya', 'bereket']],
    ['people', ['wife', 'son']],
    ['tags', ['home-ag', 'work']],
    ['events', ['ramadan', 'wedding']],
  ] as const) {
    for (const id of ids) {
      await tx.execute(
        `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)`,
        [id, id, 'now', 'now'],
      )
    }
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
const shared = { eventId: 'ramadan', personIds: ['son', 'wife'], tagIds: ['home-ag'] }

const line = (extra = {}) => ({
  date: header.date,
  walletId: 'cash',
  amount: 1500,
  categoryId: null,
  itemId: null,
  personIds: [],
  eventId: null,
  shopId: header.shopId,
  tagIds: [],
  note: '',
  toFinish: false,
  ...extra,
})

function rowsOf<T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}
interface Open extends Omit<ReceiptHeader, 'personIds' | 'tagIds'> {
  id: string | null
  personIds: string
  tagIds: string
}
const open = async () => {
  const [row] = await rowsOf<Open>(openReceiptQuery)
  return (
    row && {
      ...row,
      personIds: JSON.parse(row.personIds) as string[],
      tagIds: JSON.parse(row.tagIds) as string[],
    }
  )
}
const linksOf = async (table: string, column: string, id: string) => {
  const parent = table.startsWith('receipt') ? 'receipt_id' : 'transaction_id'
  const links = await tx.getAll<{ id: string; other: string }>(
    `SELECT id, ${column} AS other FROM ${table} WHERE ${parent} = ? ORDER BY other`,
    [id],
  )
  expect(new Set(links.map((link) => link.id)).size).toBe(links.length)
  return links.map(({ other }) => other)
}
const receipts = () => tx.getAll<Record<string, unknown>>('SELECT * FROM receipts')
const stored = () =>
  tx.getAll<Record<string, unknown>>('SELECT * FROM transactions ORDER BY position')

describe('the open receipt', () => {
  it('is none until one is started, and none again once it is closed', async () => {
    expect(await open()).toBeUndefined()
    await startReceipt(header)
    expect(await open()).toEqual({ id: null, ...header })
    await closeReceipt()
    expect(await open()).toBeUndefined()
  })

  it('stores nothing but the setting while it has no lines', async () => {
    await startReceipt(header)
    await closeReceipt()
    expect(await receipts()).toEqual([])
    expect(await tx.getAll('SELECT id FROM settings')).toEqual([])
  })

  it('is read from its row once it has a line', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    const [receipt] = await receipts()
    expect(await open()).toEqual({ id: receipt!.id, ...header })
  })

  it('is none when the setting names a receipt that has gone', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await tx.execute('DELETE FROM receipts')
    expect(await open()).toBeUndefined()
    await expect(addReceiptLine(line())).rejects.toThrow('No receipt is open')
    expect(await stored()).toHaveLength(1)
  })
})

async function enter(notes: string[]) {
  await startReceipt({ ...header, ...shared, printedTotal: 3000 })
  for (const note of notes) {
    await addReceiptLine(line({ note }))
  }
  return (await closeReceipt()) as { id: string }
}

describe('a saved receipt', () => {
  it('is named when it closes, and one with no lines is not', async () => {
    const { id } = await enter(['a'])
    expect(await receipts()).toMatchObject([{ id }])
    await startReceipt(header)
    expect(await closeReceipt()).not.toHaveProperty('id')
    expect(await closeReceipt()).toBeUndefined()
  })

  it('is open again with its header when continued, and takes a new line at the end', async () => {
    const { id } = await enter(['a', 'b'])
    expect(await continueReceipt(id)).toBeUndefined()
    expect(await open()).toEqual({ id, ...header, ...shared, printedTotal: 3000 })
    await addReceiptLine(line({ note: 'c' }))
    const lines = await rowsOf<{ note: string; position: number }>(receiptLinesQuery(id))
    expect(lines.map(({ note, position }) => [note, position])).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
  })

  it('takes the place of the open one, which it names', async () => {
    const first = await enter(['a'])
    await startReceipt(header)
    await addReceiptLine(line({ note: 'b' }))
    const second = (await open())!.id
    expect(await continueReceipt(first.id)).toEqual({ id: second })
    expect(await open()).toMatchObject({ id: first.id })
    expect(await receipts()).toHaveLength(2)
  })

  it('cannot be continued once it has gone, and the open one stays open', async () => {
    await startReceipt(header)
    await expect(continueReceipt('gone')).rejects.toThrow('The receipt no longer exists')
    expect(await open()).toMatchObject({ id: null })
  })

  it('is read with others by id, with the lines of each', async () => {
    const first = await enter(['a', 'b'])
    const second = await enter(['c'])
    await enter(['d'])
    const ids = [first.id, second.id]
    expect(await rowsOf(receiptsByIdsQuery(ids))).toHaveLength(2)
    expect(await rowsOf(receiptsByIdsQuery([first.id]))).toEqual([
      { id: first.id, shopId: 'ak-gaya', walletId: 'cash', printedTotal: 3000 },
    ])
    const lines = await rowsOf<{ receiptId: string }>(linesOfReceiptsQuery(ids))
    expect(lines).toHaveLength(3)
    expect(lines).toContainEqual({ receiptId: second.id, walletId: 'cash', amount: -1500 })
  })
})

describe('the header of a receipt with no lines', () => {
  it('keeps each changed field', async () => {
    await startReceipt({ ...header, shopId: null })
    await changeReceiptHeader({ shopId: 'bereket' })
    await changeReceiptHeader({ date: '2026-12-11' })
    await changeReceiptHeader({ walletId: 'card' })
    expect(await open()).toEqual({
      id: null,
      date: '2026-12-11',
      walletId: 'card',
      shopId: 'bereket',
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    })
    await changeReceiptHeader({ shopId: null })
    expect(await open()).toMatchObject({ date: '2026-12-11', shopId: null })
  })

  it('keeps the people, tags and event, the names in their order', async () => {
    await startReceipt(header)
    await changeReceiptHeader({ personIds: ['wife', 'son'] })
    await changeReceiptHeader({ tagIds: ['home-ag'] })
    await changeReceiptHeader({ eventId: 'ramadan' })
    expect(await open()).toEqual({ id: null, ...header, ...shared })
    await changeReceiptHeader({ personIds: [], eventId: null })
    expect(await open()).toEqual({ id: null, ...header, tagIds: ['home-ag'] })
  })

  it.each([
    ['person', { personIds: ['wife', 'gone'] }],
    ['tag', { tagIds: ['gone'] }],
    ['event', { eventId: 'gone' }],
  ])('refuses the %s when it no longer exists', async (noun, change) => {
    await startReceipt(header)
    await expect(changeReceiptHeader(change)).rejects.toThrow(`The ${noun} no longer exists`)
    expect(await open()).toEqual({ id: null, ...header })
  })

  it('refuses a wallet or shop that cannot be used', async () => {
    await startReceipt(header)
    await expect(changeReceiptHeader({ walletId: 'old' })).rejects.toThrow('“old” is archived')
    await expect(changeReceiptHeader({ shopId: 'gone' })).rejects.toThrow(
      'The shop no longer exists',
    )
    expect(await open()).toEqual({ id: null, ...header })
  })

  it('cannot be changed after the first line', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await expect(changeReceiptHeader({ date: '2026-12-11' })).rejects.toThrow(
      'only before the first line',
    )
    expect(await open()).toMatchObject(header)
  })
})

describe('the note and the printed total of a receipt', () => {
  const paper = { note: 'for the guests', printedTotal: 5500 }

  it('are kept before the first line and go into the receipt with it, not into the line', async () => {
    await startReceipt(header)
    await changeReceiptHeader({ note: paper.note })
    await changeReceiptHeader({ printedTotal: paper.printedTotal })
    expect(await open()).toEqual({ id: null, ...header, ...paper })

    await addReceiptLine(line())
    expect(await receipts()).toMatchObject([{ note: 'for the guests', printed_total: 5500 }])
    expect(await open()).toMatchObject({ ...header, ...paper })
    expect(await stored()).toMatchObject([{ note: '', amount: -1500 }])
  })

  it('can be changed and cleared after lines are typed, each on its own', async () => {
    await startReceipt(header)
    await addReceiptLine(line({ note: 'own' }))
    const lines = await stored()
    await changeReceiptHeader({ printedTotal: paper.printedTotal })
    await changeReceiptHeader({ note: paper.note })
    expect(await open()).toMatchObject({ ...header, ...paper })

    await changeReceiptHeader({ printedTotal: null })
    expect(await open()).toMatchObject({ ...header, note: paper.note, printedTotal: null })
    await changeReceiptHeader({ note: '' })
    expect(await open()).toMatchObject(header)
    expect(await stored()).toEqual(lines)
  })
})

describe('adding a line to the open receipt', () => {
  it('creates the receipt with the first line', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    const [receipt, ...others] = await receipts()
    expect(others).toEqual([])
    expect(receipt).toMatchObject({ date: '2026-12-10', wallet_id: 'cash', shop_id: 'ak-gaya' })
    expect(await stored()).toMatchObject([
      {
        receipt_id: receipt!.id,
        position: 1,
        date: '2026-12-10',
        wallet_id: 'cash',
        shop_id: 'ak-gaya',
        amount: -1500,
      },
    ])
  })

  it('stores the people, tags and event of the header on the receipt', async () => {
    await startReceipt({ ...header, ...shared })
    const { receipt_id: id } = await addReceiptLine(line())
    expect(await receipts()).toMatchObject([{ id, event_id: 'ramadan' }])
    expect(await linksOf('receipt_people', 'person_id', id!)).toEqual(['son', 'wife'])
    expect(await linksOf('receipt_tags', 'tag_id', id!)).toEqual(['home-ag'])
    expect(await open()).toEqual({ id, ...header, ...shared })
  })

  it('keeps the people, tags and event of each line its own', async () => {
    await startReceipt({ ...header, ...shared })
    const first = await addReceiptLine(line(shared))
    const own = { eventId: 'wedding', personIds: [], tagIds: ['home-ag', 'work'] }
    const second = await addReceiptLine(line(own))
    expect(await stored()).toMatchObject([{ event_id: 'ramadan' }, { event_id: 'wedding' }])
    expect(await linksOf('transaction_people', 'person_id', first.id)).toEqual(['son', 'wife'])
    expect(await linksOf('transaction_people', 'person_id', second.id)).toEqual([])
    expect(await linksOf('transaction_tags', 'tag_id', second.id)).toEqual(['home-ag', 'work'])
    expect(await open()).toMatchObject(shared)
  })

  it('gives later lines rising positions, and makes one receipt of quick ones', async () => {
    await startReceipt(header)
    await Promise.all([100, 200, 300].map((amount) => addReceiptLine(line({ amount }))))
    expect(await receipts()).toHaveLength(1)
    const rows = await stored()
    expect(rows.map(({ amount, position }) => [amount, position])).toEqual([
      [-100, 1],
      [-200, 2],
      [-300, 3],
    ])
  })

  it('counts on from the last position when a line in between has gone', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    const second = await addReceiptLine(line())
    await addReceiptLine(line())
    await deleteTransaction(second.id)
    expect(await addReceiptLine(line())).toMatchObject({ position: 4 })
  })

  it('takes the date and shop of the receipt whatever the line says, and keeps its own wallet', async () => {
    await startReceipt(header)
    await addReceiptLine(line({ date: '2026-01-01', shopId: 'bereket', walletId: 'card' }))
    expect(await stored()).toMatchObject([
      { date: '2026-12-10', shop_id: 'ak-gaya', wallet_id: 'card' },
    ])
    expect(await open()).toMatchObject({ walletId: 'cash' })
  })

  it('leaves nothing behind when the first line is refused', async () => {
    await startReceipt(header)
    await expect(addReceiptLine(line({ walletId: 'dollars' }))).rejects.toThrow(
      'No USD rate on 10 Dec',
    )
    expect(await receipts()).toEqual([])
    expect(await tx.getAll('SELECT * FROM receipt_tags')).toEqual([])
    expect(await stored()).toEqual([])
    expect(await open()).toEqual({ id: null, ...header })
  })

  it('is refused with no receipt open', async () => {
    await expect(addReceiptLine(line())).rejects.toThrow('No receipt is open')
    expect(await stored()).toEqual([])
  })
})

describe('the lines of a receipt', () => {
  it('are read by position, without those of other receipts', async () => {
    await startReceipt(header)
    await addReceiptLine(line({ note: 'other' }))
    await startReceipt(header)
    await addReceiptLine(line({ note: 'a' }))
    await addReceiptLine(line({ note: 'b' }))
    const { id } = (await open())!
    const lines = await rowsOf<{ note: string; receiptId: string; personIds: string }>(
      receiptLinesQuery(id!),
    )
    expect(lines.map(({ note }) => note)).toEqual(['a', 'b'])
    expect(lines[0]).toMatchObject({ receiptId: id, position: 1, personIds: '[]' })
  })

  it('refuse another date or shop, but not the ones they have', async () => {
    await startReceipt(header)
    const { id } = await addReceiptLine(line())
    await expect(changeTransaction(id, { date: '2026-12-11' })).rejects.toThrow(
      'The receipt sets the date. Change it in the receipt’s header.',
    )
    await expect(changeTransaction(id, { shopId: null })).rejects.toThrow(
      'The receipt sets the shop. Change it in the receipt’s header.',
    )
    await changeTransaction(id, { date: header.date, shopId: header.shopId, walletId: 'card' })
    expect(await stored()).toMatchObject([
      { date: '2026-12-10', shop_id: 'ak-gaya', wallet_id: 'card', position: 1 },
    ])
  })

  it('change their wallet, people, tags and event without changing another line or the header', async () => {
    await startReceipt({ ...header, ...shared })
    const first = await addReceiptLine(line(shared))
    const second = await addReceiptLine(line(shared))
    await changeTransaction(first.id, {
      walletId: 'card',
      eventId: null,
      personIds: ['wife'],
      tagIds: ['work'],
    })
    expect(await stored()).toMatchObject([
      { wallet_id: 'card', event_id: null },
      { wallet_id: 'cash', event_id: 'ramadan' },
    ])
    expect(await linksOf('transaction_people', 'person_id', first.id)).toEqual(['wife'])
    expect(await linksOf('transaction_people', 'person_id', second.id)).toEqual(['son', 'wife'])
    expect(await linksOf('transaction_tags', 'tag_id', second.id)).toEqual(['home-ag'])
    expect(await open()).toMatchObject({ walletId: 'cash', ...shared })
  })

  it('cannot lose the only one, and take back a deleted one at its position', async () => {
    await startReceipt(header)
    const first = await addReceiptLine(line({ note: 'a' }))
    await expect(deleteTransaction(first.id)).rejects.toThrow('only line')
    expect(await stored()).toHaveLength(1)

    await addReceiptLine(line({ note: 'b' }))
    await restoreTransaction(await deleteTransaction(first.id))
    expect(await stored()).toMatchObject([
      { note: 'a', position: 1, receipt_id: first.receipt_id },
      { note: 'b', position: 2 },
    ])
  })
})

/** Takes 100 off every line it is given. */
const takeOne = (lines: DiscountableLine[]) =>
  lines.map(({ id, amount, priceBeforeDiscount }) => ({
    id,
    amount: amount + 100,
    priceBeforeDiscount: priceBeforeDiscount ?? amount,
  }))
const prices = async () => {
  const rows = await stored()
  return rows.map((row) => [row.amount, row.price_before_discount])
}

describe('a discount on the receipt', () => {
  it('gets the lines by position, with their currency and that of the header', async () => {
    await tx.execute(
      'INSERT INTO rates (id, currency, start_date, rate, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['usd', 'USD', '2026-01-01', 19.5, 'now', 'now'],
    )
    await startReceipt(header)
    await addReceiptLine(line({ note: 'other receipt' }))
    await startReceipt(header)
    const first = await addReceiptLine(line({ priceBeforeDiscount: 2000 }))
    const second = await addReceiptLine(line({ walletId: 'dollars', amount: 700 }))
    const spread = vi.fn(() => [])
    await discountReceipt(spread)
    expect(spread).toHaveBeenCalledWith([
      {
        id: first.id,
        amount: -1500,
        priceBeforeDiscount: -2000,
        currency: 'TMT',
        headerCurrency: 'TMT',
      },
      {
        id: second.id,
        amount: -700,
        priceBeforeDiscount: null,
        currency: 'USD',
        headerCurrency: 'TMT',
      },
    ])
  })

  it('gets no lines before the first one', async () => {
    await startReceipt(header)
    const spread = vi.fn(() => [])
    await discountReceipt(spread)
    expect(spread).toHaveBeenCalledWith([])
  })

  it('changes the amount and price of its lines only, and a later line keeps its own', async () => {
    await startReceipt(header)
    const first = await addReceiptLine(line({ note: 'a' }))
    await addReceiptLine(line({ amount: 900, priceBeforeDiscount: 1000 }))
    await discountReceipt(takeOne)
    await addReceiptLine(line({ amount: 500 }))
    expect(await prices()).toEqual([
      [-1400, -1500],
      [-800, -1000],
      [-500, null],
    ])
    const [changed] = await stored()
    expect(changed).toEqual({
      ...first,
      amount: -1400,
      price_before_discount: -1500,
      updated_at: changed!.updated_at,
    })
  })

  it('is undone to the amounts and prices before it', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await addReceiptLine(line({ amount: 900, priceBeforeDiscount: 1000 }))
    const done = await discountReceipt(takeOne)
    await closeReceipt()
    await undoDiscount(done)
    expect(await prices()).toEqual([
      [-1500, null],
      [-900, -1000],
    ])
  })

  it('changes nothing when the spread refuses', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await expect(
      discountReceipt(() => {
        throw new Error('too small')
      }),
    ).rejects.toThrow('too small')
    expect(await prices()).toEqual([[-1500, null]])
  })

  it('is not undone at all when one line has changed or gone since', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    const second = await addReceiptLine(line())
    const done = await discountReceipt(takeOne)

    await changeTransaction(second.id, { amount: 1200 })
    await expect(undoDiscount(done)).rejects.toThrow(
      'The amount of a line has changed since the discount.',
    )
    expect(await prices()).toEqual([
      [-1400, -1500],
      [-1200, -1500],
    ])

    await deleteTransaction(second.id)
    await expect(undoDiscount(done)).rejects.toThrow('A line no longer exists')
    expect(await prices()).toEqual([[-1400, -1500]])
  })

  it('is refused with no receipt open', async () => {
    await expect(discountReceipt(takeOne)).rejects.toThrow('No receipt is open')
  })
})
