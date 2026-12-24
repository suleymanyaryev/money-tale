import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewName } from '@/shared/names/new-name'
import { changeMany } from './many-transactions'
import type { WriteTx } from './migrations'
import { resolveNewNames } from './new-names'
import { addReceiptLine, changeReceiptHeader, startReceipt } from './receipts'
import { testDb } from './test-db'
import { addTransaction, changeTransaction } from './transactions'
import { addTransfer, changeTransfer } from './transfers'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await tx.execute('INSERT INTO data_settings (id, value) VALUES (?, ?)', ['main_currency', 'TMT'])
  for (const id of ['cash', 'home']) {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES (?, ?, 'TMT', 0, 0, 0, 'now', 'now')",
      [id, id],
    )
  }
  for (const [id, kind] of [
    ['taxi', 'expense'],
    ['transfer', null],
  ]) {
    await tx.execute(
      "INSERT INTO categories (id, name, kind, icon, color, archived, created_at, updated_at) VALUES (?, ?, ?, 'car', 'blue', 0, 'now', 'now')",
      [id!, id!, kind!],
    )
  }
})

const made = (list: NewName['list'], name: string): NewName => ({ list, name, id: `new:${list}` })

const draft = {
  date: '2026-12-10',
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
}

const transfer = () =>
  addTransfer({
    date: '2026-12-10',
    fromWalletId: 'cash',
    toWalletId: 'home',
    amountOut: 500,
    tagIds: [],
    note: '',
  })

const idsIn = async (table: 'items' | 'people' | 'tags' | 'shops') => {
  const rows = await tx.getAll<{ id: string }>(`SELECT id FROM ${table}`)
  return rows.map(({ id }) => id)
}

const linked = async (table: 'transaction_people' | 'transaction_tags', column: string) => {
  const rows = await tx.getAll<Record<string, string>>(`SELECT ${column} FROM ${table}`)
  return rows.map((row) => row[column])
}

describe('a change with a new name', () => {
  it('makes it with the change of a transaction', async () => {
    const { id } = await addTransaction(draft)

    await changeTransaction(id, {
      itemId: 'new:item',
      personIds: ['new:person'],
      newNames: [made('item', 'Pota'), made('person', 'Ali')],
    })

    const [item] = await idsIn('items')
    expect(await tx.getAll('SELECT item_id AS itemId FROM transactions')).toEqual([
      { itemId: item },
    ])
    expect(await linked('transaction_people', 'person_id')).toEqual(await idsIn('people'))
  })

  it('makes nothing when the change of a transaction is refused', async () => {
    const { id } = await addTransaction(draft)
    const change = changeTransaction(id, {
      shopId: 'new:shop',
      priceBeforeDiscount: 100,
      newNames: [made('shop', 'Bereket')],
    })

    await expect(change).rejects.toThrow('more than the amount')
    expect(await idsIn('shops')).toEqual([])
  })

  it('makes it for the header of a receipt and for its lines', async () => {
    await startReceipt({
      date: '2026-12-10',
      walletId: 'cash',
      shopId: null,
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    })
    await addReceiptLine(draft)

    await changeReceiptHeader({ tagIds: ['new:tag'], newNames: [made('tag', 'trip')] })

    const tags = await idsIn('tags')
    expect(await linked('transaction_tags', 'tag_id')).toEqual(tags)
    expect(await tx.getAll('SELECT tag_id AS id FROM receipt_tags')).toEqual([{ id: tags[0] }])
  })

  it('makes it for both halves of a transfer', async () => {
    const { out } = await transfer()

    await changeTransfer(out.transfer_id!, {
      tagIds: ['new:tag'],
      newNames: [made('tag', 'trip')],
    })

    const [tag] = await idsIn('tags')
    expect(await linked('transaction_tags', 'tag_id')).toEqual([tag, tag])
  })

  it('makes it once for many transactions', async () => {
    const first = await addTransaction(draft)
    const second = await addTransaction(draft)

    const { refusals } = await changeMany([first.id, second.id], {
      addPersonId: 'new:person',
      newNames: [made('person', 'Ali')],
    })

    const [person] = await idsIn('people')
    expect(refusals).toEqual([])
    expect(await linked('transaction_people', 'person_id')).toEqual([person, person])
  })

  it('makes nothing when one of the many refuses', async () => {
    const single = await addTransaction(draft)
    const { out } = await transfer()

    const { refusals } = await changeMany([single.id, out.id], {
      addPersonId: 'new:person',
      newNames: [made('person', 'Ali')],
    })

    expect(refusals).toHaveLength(1)
    expect(await idsIn('people')).toEqual([])
  })
})

describe('the ids of new names', () => {
  it('are those of the names there are, or of names made now', async () => {
    const change = { itemId: 'new:item', newNames: [made('item', 'Pota')] }

    const first = await resolveNewNames(change)
    const again = await resolveNewNames(change)

    const [item] = await idsIn('items')
    expect(first).toEqual({ itemId: item })
    expect(again).toEqual({ itemId: item })
  })

  it('leave a change with no new name as it is', async () => {
    const change = { tagIds: ['gift'] }

    expect(await resolveNewNames(change)).toBe(change)
  })
})
