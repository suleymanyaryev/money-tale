import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteMany, restoreMany } from './many-transactions'
import type { WriteTx } from './migrations'
import {
  addToReceipt,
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
  stepReceiptDate,
  takeOutOfReceipt,
  undoAddToReceipt,
  undoDiscount,
  undoTakeOut,
  type DiscountableLine,
} from './receipts'
import type { ReceiptHeader } from './receipt-rows'
import { testDb } from './test-db'
import { transactionsByIdsQuery } from './transaction-queries'
import { addTransaction, changeTransaction } from './transactions'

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

/** One line as the header, one with its own wallet and event, one that adds a tag and a person and drops the header's. */
async function threeLines() {
  await startReceipt({ ...header, ...shared })
  const plain = await addReceiptLine(line(shared))
  const own = await addReceiptLine(line({ ...shared, walletId: 'dollars', eventId: 'wedding' }))
  const adds = await addReceiptLine(line({ ...shared, personIds: [], tagIds: ['work'] }))
  return [plain.id, own.id, adds.id] as const
}
const linkIds = async (table: string) => {
  const links = await tx.getAll<{ id: string }>(`SELECT id FROM ${table}`)
  return links.map(({ id }) => id)
}
const columnOfLines = async (column: string) => {
  const rows = await stored()
  return rows.map((row) => row[column])
}
const lineOf = async (id: string) => {
  const rows = await stored()
  return rows.find((row) => row.id === id)
}
const back = () => stepReceiptDate((date) => (date === '2026-12-10' ? '2026-12-09' : '2026-12-08'))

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

  it('takes a line with a quantity, a unit and a size', async () => {
    for (const id of ['pack', 'piece']) {
      await tx.execute('INSERT INTO units (id, name) VALUES (?, ?)', [id, id])
    }
    await startReceipt(header)
    await addReceiptLine(
      line({ quantity: 2000, unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'piece' }),
    )
    const receipt = await open()
    expect(await rowsOf(receiptLinesQuery(receipt!.id!))).toMatchObject([
      { quantity: 2000, unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'piece' },
    ])
  })

  it.each([
    ['transfer', 'Transfer is only for'],
    ['correction', 'Correction is only made by counting a wallet.'],
  ])('refuses a line in the category %s and stores nothing', async (categoryId, reason) => {
    await startReceipt(header)
    await expect(addReceiptLine(line({ categoryId }))).rejects.toThrow(reason)
    expect(await stored()).toEqual([])
    expect(await receipts()).toEqual([])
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
})

it('changes a field of a header with no lines whose tag has been deleted since', async () => {
  await startReceipt({ ...header, ...shared })
  await tx.execute('DELETE FROM tags WHERE id = ?', ['home-ag'])
  await changeReceiptHeader({ date: '2026-12-11' })
  expect(await open()).toMatchObject({ date: '2026-12-11', tagIds: [] })
})

describe('the header of a receipt with lines', () => {
  beforeEach(async () => {
    for (const [date, rate] of [
      ['2026-12-05', 19.5],
      ['2026-12-12', 20.5],
    ]) {
      await tx.execute('INSERT INTO rates (id, currency, start_date, rate) VALUES (?, ?, ?, ?)', [
        date,
        'USD',
        date,
        rate,
      ])
    }
  })

  it('gives a new date to every line, with the rate of that day', async () => {
    await threeLines()
    await changeReceiptHeader({ date: '2026-12-12' })
    expect(await open()).toMatchObject({ ...header, ...shared, date: '2026-12-12' })
    expect(await stored()).toMatchObject([
      { date: '2026-12-12', wallet_id: 'cash', rate: 1 },
      { date: '2026-12-12', wallet_id: 'dollars', rate: 20.5 },
      { date: '2026-12-12', wallet_id: 'cash', rate: 1 },
    ])
  })

  it('keeps a typed rate of a line that gets a new date, also one equal to the list', async () => {
    await startReceipt(header)
    await addReceiptLine(line({ walletId: 'dollars', rate: 19.5 }))
    await changeReceiptHeader({ date: '2026-12-12' })
    expect(await stored()).toMatchObject([{ date: '2026-12-12', rate: 19.5, rate_typed: 1 }])
  })

  it('gives a new shop to every line, and clears it from every line', async () => {
    await threeLines()
    await changeReceiptHeader({ shopId: 'bereket' })
    expect(await open()).toMatchObject({ shopId: 'bereket' })
    expect(await columnOfLines('shop_id')).toEqual(['bereket', 'bereket', 'bereket'])
    await changeReceiptHeader({ shopId: null })
    expect(await open()).toMatchObject({ shopId: null })
    expect(await columnOfLines('shop_id')).toEqual([null, null, null])
  })

  it('gives a new wallet to the lines that had the old one, with its rate', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await addReceiptLine(line({ walletId: 'card' }))
    const [, ownBefore] = await stored()
    await changeReceiptHeader({ walletId: 'dollars' })
    expect(await open()).toMatchObject({ walletId: 'dollars' })
    const [first, own] = await stored()
    expect(first).toMatchObject({ wallet_id: 'dollars', rate: 19.5, amount: -1500 })
    expect(own).toEqual(ownBefore)
  })

  it('gives a new event to the lines that had the old one, and clears it from them', async () => {
    await threeLines()
    await changeReceiptHeader({ eventId: null })
    expect(await columnOfLines('event_id')).toEqual([null, 'wedding', null])
    await changeReceiptHeader({ eventId: 'ramadan' })
    expect(await columnOfLines('event_id')).toEqual(['ramadan', 'wedding', 'ramadan'])
    expect(await open()).toMatchObject({ eventId: 'ramadan' })
  })

  it('takes a removed tag from every line, and keeps one typed on a line only', async () => {
    const [plain, own, adds] = await threeLines()
    await changeReceiptHeader({ tagIds: [] })
    expect(await open()).toMatchObject({ tagIds: [] })
    expect(await linksOf('transaction_tags', 'tag_id', plain)).toEqual([])
    expect(await linksOf('transaction_tags', 'tag_id', own)).toEqual([])
    expect(await linksOf('transaction_tags', 'tag_id', adds)).toEqual(['work'])
  })

  it('gives an added tag to the lines that lack it, and does not bring back a dropped one', async () => {
    const [plain, own, adds] = await threeLines()
    const lineLinks = await linkIds('transaction_tags')
    const headerLinks = await linkIds('receipt_tags')
    await changeReceiptHeader({ tagIds: ['home-ag', 'work'] })
    expect(await open()).toMatchObject({ tagIds: ['home-ag', 'work'] })
    expect(await linksOf('transaction_tags', 'tag_id', plain)).toEqual(['home-ag', 'work'])
    expect(await linksOf('transaction_tags', 'tag_id', own)).toEqual(['home-ag', 'work'])
    expect(await linksOf('transaction_tags', 'tag_id', adds)).toEqual(['work'])
    // Links that stay keep their rows.
    expect(await linkIds('transaction_tags')).toEqual(expect.arrayContaining(lineLinks))
    expect(await linkIds('receipt_tags')).toEqual(expect.arrayContaining(headerLinks))
  })

  it('takes a removed person from every line, and gives them an added one', async () => {
    const [plain, own, adds] = await threeLines()
    await changeReceiptHeader({ personIds: ['wife'] })
    expect(await open()).toMatchObject({ personIds: ['wife'] })
    for (const [id, people] of [
      [plain, ['wife']],
      [own, ['wife']],
      [adds, []],
    ] as const) {
      expect(await linksOf('transaction_people', 'person_id', id)).toEqual(people)
    }
    await changeReceiptHeader({ personIds: ['wife', 'son'] })
    expect(await linksOf('transaction_people', 'person_id', plain)).toEqual(['son', 'wife'])
    expect(await linksOf('transaction_people', 'person_id', adds)).toEqual(['son'])
  })

  it('leaves the lines of another receipt alone', async () => {
    const [first] = await threeLines()
    const before = await lineOf(first)
    await startReceipt(header)
    await addReceiptLine(line())
    await changeReceiptHeader({ date: '2026-12-11', walletId: 'card' })
    expect(await lineOf(first)).toEqual(before)
  })

  it('changes nothing when one line has no rate', async () => {
    await threeLines()
    const lines = await stored()
    const receipt = await receipts()
    await expect(
      changeReceiptHeader({ date: '2026-12-01', shopId: 'bereket', tagIds: [] }),
    ).rejects.toThrow('No USD rate on 1 Dec')
    expect(await stored()).toEqual(lines)
    expect(await receipts()).toEqual(receipt)
    expect(await open()).toMatchObject({ ...header, ...shared })
  })

  it.each([
    ['“old” is archived', { walletId: 'old' }],
    ['The shop no longer exists', { shopId: 'gone' }],
    ['The event no longer exists', { eventId: 'gone' }],
    ['The person no longer exists', { personIds: ['gone'] }],
    ['The tag no longer exists', { tagIds: ['gone'] }],
  ])('refuses what cannot be used, also when no line would take it: %s', async (reason, change) => {
    await startReceipt(header)
    await addReceiptLine(line({ walletId: 'card', eventId: 'wedding' }))
    const lines = await stored()
    await expect(changeReceiptHeader(change)).rejects.toThrow(reason)
    expect(await stored()).toEqual(lines)
    expect(await open()).toMatchObject(header)
  })
})

describe('stepping the date of the open receipt', () => {
  it('counts from the stored date, so quick steps all count', async () => {
    await startReceipt(header)
    await Promise.all([back(), back()])
    expect(await open()).toEqual({ id: null, ...header, date: '2026-12-08' })
  })

  it('changes the lines too', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    await Promise.all([back(), back()])
    expect(await open()).toMatchObject({ date: '2026-12-08' })
    expect(await stored()).toMatchObject([{ date: '2026-12-08' }])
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
  it('keeps the period of the line, also when the header moves to another day', async () => {
    const period = { period_start: '2026-06', period_end: '2026-11' }
    await startReceipt(header)
    await addReceiptLine(line({ periodStart: '2026-06', periodEnd: '2026-11' }))
    expect(await stored()).toMatchObject([period])

    await changeReceiptHeader({ date: '2026-12-11' })
    expect(await stored()).toMatchObject([{ ...period, date: '2026-12-11' }])
  })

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
    await deleteMany([second.id])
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

  it.each(['before the first line', 'after it'])(
    'takes only a line with its own wallet once the wallet of the header is archived, %s',
    async (when) => {
      await startReceipt(header)
      if (when === 'after it') {
        await addReceiptLine(line())
      }
      const before = await stored()
      await tx.execute('UPDATE wallets SET archived = 1 WHERE id = ?', ['cash'])

      await expect(addReceiptLine(line())).rejects.toThrow('“cash” is archived')
      expect(await stored()).toEqual(before)
      await addReceiptLine(line({ walletId: 'card' }))
      expect(await stored()).toHaveLength(before.length + 1)
    },
  )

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

  it('take back a deleted one at its position', async () => {
    await startReceipt(header)
    const first = await addReceiptLine(line({ note: 'a' }))
    await addReceiptLine(line({ note: 'b' }))
    await restoreMany(await deleteMany([first.id]))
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
        refund: 0,
        currency: 'TMT',
        headerCurrency: 'TMT',
      },
      {
        id: second.id,
        amount: -700,
        priceBeforeDiscount: null,
        refund: 0,
        currency: 'USD',
        headerCurrency: 'TMT',
      },
    ])
  })

  it('tells which lines are refunds, and leaves one as it is when it gets no new price', async () => {
    for (const [id, kind] of [
      ['food', 'expense'],
      ['found', 'income'],
    ]) {
      await tx.execute(
        'INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, 0, ?, ?)',
        [id, id, kind, 'car', 'blue', 'now', 'now'],
      )
    }
    await startReceipt(header)
    await addReceiptLine(line({ categoryId: 'food' }))
    const refund = await addReceiptLine(line({ categoryId: 'food', amount: 1200, refund: true }))
    await addReceiptLine(line({ categoryId: 'found', amount: 300 }))

    const spread = vi.fn((lines: DiscountableLine[]) => takeOne(lines.slice(0, 1)))
    await discountReceipt(spread)

    expect(spread.mock.lastCall![0]).toMatchObject([
      { amount: -1500, refund: 0 },
      { amount: 1200, refund: 1 },
      { amount: 300, refund: 0 },
    ])
    const [, after] = await stored()
    expect(after).toEqual(refund)
    expect(await rowsOf(receiptLinesQuery(refund.receipt_id!))).toMatchObject([
      { refund: 0 },
      { refund: 1, amount: 1200 },
      { refund: 0 },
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

    await deleteMany([second.id])
    await expect(undoDiscount(done)).rejects.toThrow('A line no longer exists')
    expect(await prices()).toEqual([[-1400, -1500]])
  })

  it('is refused with no receipt open', async () => {
    await expect(discountReceipt(takeOne)).rejects.toThrow('No receipt is open')
  })
})

describe('a line with an original amount', () => {
  it('keeps it, and refuses a wallet of that currency for the whole receipt', async () => {
    await insertDollarRates()
    await startReceipt(header)
    await addReceiptLine(line())
    const { id } = await addReceiptLine(line({ originalAmount: 5000, originalCurrency: 'USD' }))
    const before = await everything()
    expect(await rowsOf(transactionsByIdsQuery([id]))).toMatchObject([
      { amount: -1500, originalAmount: -5000, originalCurrency: 'USD' },
    ])

    await expect(changeReceiptHeader({ walletId: 'dollars' })).rejects.toThrow(
      'The original amount cannot be in USD, the currency of the wallet.',
    )
    expect(await everything()).toEqual(before)
  })
})

async function insertDollarRates() {
  for (const [id, rate, from] of [
    ['early', 19, '2026-12-01'],
    ['late', 20, '2026-12-08'],
  ] as const) {
    await tx.execute(
      'INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, 'USD', rate, from, 'now', 'now'],
    )
  }
}

const single = (extra = {}) =>
  addTransaction(
    line({
      date: '2026-12-05',
      shopId: 'bereket',
      walletId: 'dollars',
      eventId: 'wedding',
      personIds: ['son'],
      tagIds: ['work'],
      note: 'single',
      ...extra,
    }),
  )

const onlyLine = async () => {
  await startReceipt({ ...header, ...shared, note: 'for guests', printedTotal: 1500 })
  return addReceiptLine(line({ ...shared, note: 'a' }))
}

/** Everything a move of a line writes to, for "as it was". */
const everything = async () => {
  const tables = [
    'transactions',
    'transaction_people',
    'transaction_tags',
    'receipts',
    'receipt_people',
    'receipt_tags',
    'settings',
  ]
  const rows = await Promise.all(
    tables.map((name) => tx.getAll(`SELECT * FROM ${name} ORDER BY id`)),
  )
  return JSON.parse(
    JSON.stringify(rows, (key, value: unknown) =>
      // The time of the last write is not put back.
      key === 'updated_at' ? undefined : value,
    ),
  ) as unknown
}
const notesInOrder = async () => {
  const rows = await stored()
  return rows.filter((row) => row.receipt_id).map(({ note, position }) => [note, position])
}

describe.each([
  {
    move: 'deleting',
    leave: async (id: string) => {
      const deleted = await deleteMany([id])
      // Whether the receipt is open now, as undoing a take out says it.
      return async () => Boolean(await restoreMany(deleted))
    },
  },
  {
    move: 'taking out',
    leave: async (id: string) => {
      const taken = await takeOutOfReceipt(id)
      return () => undoTakeOut(taken)
    },
  },
])('$move a line of a receipt', ({ leave }) => {
  beforeEach(insertDollarRates)

  it('leaves the receipt with its other lines, and undo puts it back at its position', async () => {
    await threeLines()
    const [, second] = await stored()
    const before = await everything()
    const undo = await leave(second!.id as string)
    expect(await receipts()).toHaveLength(1)
    expect(await notesInOrder()).toHaveLength(2)
    await undo()
    expect(await everything()).toEqual(before)
  })

  it('puts the last line back before one added since', async () => {
    await startReceipt(header)
    await addReceiptLine(line({ note: 'a' }))
    const { id } = await addReceiptLine(line({ note: 'b' }))
    const undo = await leave(id)
    await addReceiptLine(line({ note: 'c' }))
    await undo()
    expect(await notesInOrder()).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
    ])
  })

  it('removes a closed receipt with its last line, and undo brings it back closed', async () => {
    const { id } = await onlyLine()
    await closeReceipt()
    const before = await everything()
    const undo = await leave(id)
    expect(await receipts()).toEqual([])
    expect(await linkIds('receipt_people')).toEqual([])
    expect(await linkIds('receipt_tags')).toEqual([])
    expect(await open()).toBeUndefined()
    await undo()
    expect(await everything()).toEqual(before)
  })

  it('keeps the header of an open receipt open, and undo makes it the stored receipt again', async () => {
    const { id, receipt_id: receiptId } = await onlyLine()
    const before = await everything()
    const undo = await leave(id)
    expect(await receipts()).toEqual([])
    const kept = { ...header, ...shared, note: 'for guests', printedTotal: 1500 }
    expect(await open()).toEqual({ id: null, ...kept })
    await undo()
    expect(await everything()).toEqual(before)
    expect(await open()).toEqual({ id: receiptId, ...kept })
  })

  it('undoes into the receipt that went on with a new line', async () => {
    const { id, receipt_id: receiptId } = await onlyLine()
    const undo = await leave(id)
    await addReceiptLine(line({ note: 'b' }))
    await undo()
    expect(await receipts()).toMatchObject([{ id: receiptId }])
    expect(await notesInOrder()).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })

  it('keeps what the open header took since, on undo', async () => {
    const { id, receipt_id: receiptId } = await onlyLine()
    const undo = await leave(id)
    await changeReceiptHeader({ printedTotal: 9900, tagIds: ['work'] })
    await undo()
    expect(await open()).toMatchObject({ id: receiptId, printedTotal: 9900, tagIds: ['work'] })
    expect(await linksOf('transaction_tags', 'tag_id', id)).toEqual(['home-ag'])
  })

  it('opens the receipt again on undo after closing it, but not in place of another', async () => {
    const { id, receipt_id: receiptId } = await onlyLine()
    let undo = await leave(id)
    await closeReceipt()
    expect(await undo()).toBe(true)
    expect(await open()).toMatchObject({ id: receiptId, ...shared })

    undo = await leave(id)
    await startReceipt({ ...header, note: 'another' })
    expect(await undo()).toBe(false)
    expect(await receipts()).toMatchObject([{ id: receiptId }])
    expect(await open()).toMatchObject({ id: null, note: 'another' })
  })

  it.each([
    ['date', { date: '2026-12-11' }],
    ['shop', { shopId: 'bereket' }],
  ])('is not undone when the %s of the receipt has changed since', async (name, change) => {
    const { id } = await onlyLine()
    const reason = `The line and the receipt no longer have the same ${name}.`
    let undo = await leave(id)
    await changeReceiptHeader(change)
    let before = await everything()
    await expect(undo()).rejects.toThrow(reason)
    expect(await everything()).toEqual(before)

    await startReceipt(header)
    const first = await addReceiptLine(line())
    await addReceiptLine(line())
    undo = await leave(first.id)
    await changeReceiptHeader(change)
    before = await everything()
    await expect(undo()).rejects.toThrow(reason)
    expect(await everything()).toEqual(before)
  })

  it('is not undone when the receipt has gone by other means', async () => {
    const [id, ...others] = await threeLines()
    const undo = await leave(id)
    for (const other of others) {
      await deleteMany([other])
    }
    const before = await everything()
    await expect(undo()).rejects.toThrow('The receipt no longer exists')
    expect(await everything()).toEqual(before)
  })

  it.each([
    ['wallets', 'cash', 'The wallet'],
    ['shops', 'ak-gaya', 'The shop'],
    ['events', 'ramadan', 'The event'],
    ['people', 'wife', 'The person'],
    ['tags', 'home-ag', 'The tag'],
  ])(
    'does not bring back a receipt that names one of the %s that is gone',
    async (table, name, noun) => {
      await startReceipt({ ...header, ...shared })
      const { id } = await addReceiptLine(line({ walletId: 'card' }))
      await closeReceipt()
      const undo = await leave(id)
      await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [name])
      const before = await everything()
      await expect(undo()).rejects.toThrow(`${noun} no longer exists`)
      expect(await everything()).toEqual(before)
    },
  )
})

describe('taking a line out of its receipt', () => {
  beforeEach(insertDollarRates)

  it('clears its receipt and position and changes nothing else', async () => {
    const [, id] = await threeLines()
    const before = await lineOf(id)
    await takeOutOfReceipt(id)
    expect(await lineOf(id)).toEqual({
      ...before,
      receipt_id: null,
      position: null,
      updated_at: expect.any(String) as string,
    })
    expect(await linksOf('transaction_people', 'person_id', id)).toEqual(['son', 'wife'])
    expect(await linksOf('transaction_tags', 'tag_id', id)).toEqual(['home-ag'])
  })

  it('is refused for a transaction in no receipt, or gone', async () => {
    const { id } = await addTransaction(line())
    await expect(takeOutOfReceipt(id)).rejects.toThrow('This transaction is in no receipt.')
    await expect(takeOutOfReceipt('gone')).rejects.toThrow('The transaction no longer exists')
  })

  it('is not undone once the line has gone or is in a receipt again', async () => {
    const [, id] = await threeLines()
    const taken = await takeOutOfReceipt(id)
    await addToReceipt(id)
    await expect(undoTakeOut(taken)).rejects.toThrow('This transaction is already in a receipt.')
    await deleteMany([id])
    await expect(undoTakeOut(taken)).rejects.toThrow('The transaction no longer exists')
  })

  it('is not undone when the line has another date by now', async () => {
    const [, id] = await threeLines()
    const taken = await takeOutOfReceipt(id)
    await changeTransaction(id, { date: '2026-12-11' })
    await expect(undoTakeOut(taken)).rejects.toThrow('no longer have the same date')
  })
})

describe('adding a transaction to the open receipt', () => {
  beforeEach(insertDollarRates)

  it('puts it last with the date, its rate and the shop of the receipt, and keeps the rest', async () => {
    await startReceipt({ ...header, ...shared })
    const { receipt_id: receiptId } = await addReceiptLine(line())
    const { id } = await single()
    await addToReceipt(id)
    expect(await lineOf(id)).toMatchObject({
      receipt_id: receiptId,
      position: 2,
      date: '2026-12-10',
      rate: 20,
      shop_id: 'ak-gaya',
      wallet_id: 'dollars',
      event_id: 'wedding',
      amount: -1500,
      note: 'single',
    })
    expect(await linksOf('transaction_people', 'person_id', id)).toEqual(['son'])
    expect(await linksOf('transaction_tags', 'tag_id', id)).toEqual(['work'])
  })

  it('keeps the rate when the date is the same', async () => {
    await startReceipt(header)
    const { id } = await single({ date: header.date })
    await tx.execute("UPDATE rates SET rate = 30 WHERE id = 'late'")
    await addToReceipt(id)
    expect(await lineOf(id)).toMatchObject({ rate: 20 })
  })

  it('creates the receipt when it is the first line, and undo leaves the header open', async () => {
    await startReceipt({ ...header, ...shared })
    const { id } = await single()
    const before = await lineOf(id)
    const added = await addToReceipt(id)
    expect(await open()).toMatchObject({ id: expect.any(String) as string, ...shared })
    expect(await notesInOrder()).toEqual([['single', 1]])

    await undoAddToReceipt(added)
    expect(await lineOf(id)).toEqual({ ...before, updated_at: expect.any(String) as string })
    expect(await receipts()).toEqual([])
    expect(await open()).toEqual({ id: null, ...header, ...shared })
  })

  it('is undone to the date, rate and shop it had, and leaves the other lines', async () => {
    await startReceipt(header)
    await addReceiptLine(line())
    const { id } = await single()
    const before = await everything()
    await undoAddToReceipt(await addToReceipt(id))
    expect(await everything()).toEqual(before)
  })

  it('keeps a typed rate on the new date, and undo leaves it typed', async () => {
    await startReceipt(header)
    const { id } = await single({ rate: 21 })
    const added = await addToReceipt(id)
    expect(await lineOf(id)).toMatchObject({ date: header.date, rate: 21, rate_typed: 1 })

    await undoAddToReceipt(added)
    expect(await lineOf(id)).toMatchObject({ date: '2026-12-05', rate: 21, rate_typed: 1 })
  })

  it('is undone to the empty mark that the row had', async () => {
    await startReceipt(header)
    const { id } = await single()
    await tx.execute('UPDATE transactions SET rate_typed = NULL WHERE id = ?', [id])

    await undoAddToReceipt(await addToReceipt(id))
    expect(await lineOf(id)).toMatchObject({ rate_typed: null })
  })

  it('is refused for a correction', async () => {
    const { id } = await single()
    await tx.execute("UPDATE transactions SET category_id = 'correction' WHERE id = ?", [id])
    await startReceipt(header)
    const before = await everything()

    await expect(addToReceipt(id)).rejects.toThrow(
      'A receipt holds only what was bought, not a correction.',
    )
    expect(await everything()).toEqual(before)
  })

  it('is refused for one already in a receipt, with none open, and for a day with no rate', async () => {
    const { id } = await single()
    await expect(addToReceipt(id)).rejects.toThrow('No receipt is open')
    await startReceipt({ ...header, date: '2026-11-01' })
    await expect(addToReceipt(id)).rejects.toThrow('No USD rate on 1 Nov')
    expect(await receipts()).toEqual([])
    await startReceipt(header)
    await addToReceipt(id)
    await expect(addToReceipt(id)).rejects.toThrow('This transaction is already in a receipt.')
  })

  it('is refused for a debt transaction, which cannot be typed as a line either', async () => {
    await tx.execute("INSERT INTO people (id, name) VALUES ('ali', 'Ali')")
    await tx.execute("INSERT INTO categories (id, name, archived) VALUES ('debt', 'Debt', 0)")
    const debt = { categoryId: 'debt', direction: 'out' as const, personIds: ['ali'] }
    const lent = await addTransaction(line({ walletId: 'cash', shopId: null, ...debt }))
    await startReceipt(header)

    const reason = 'A receipt holds only what was bought, not a debt transaction.'
    await expect(addToReceipt(lent.id)).rejects.toThrow(reason)
    await expect(addReceiptLine(line(debt))).rejects.toThrow(reason)
    expect(await receipts()).toEqual([])
  })

  it('is not undone when the line has changed or gone since, or its old shop has', async () => {
    await startReceipt(header)
    const { id } = await single()
    let added = await addToReceipt(id)
    await changeTransaction(id, { walletId: 'cash' })
    await expect(undoAddToReceipt(added)).rejects.toThrow('The line has changed since.')

    const other = await single()
    added = await addToReceipt(other.id)
    await tx.execute("DELETE FROM shops WHERE id = 'bereket'")
    await expect(undoAddToReceipt(added)).rejects.toThrow('The shop no longer exists')
    await deleteMany([other.id])
    await expect(undoAddToReceipt(added)).rejects.toThrow('The transaction no longer exists')
  })
})
