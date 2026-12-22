import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addEvent, deleteEvent, eventsUsesQuery, mergeEvent, restoreEvent } from './events'
import type { WriteTx } from './migrations'
import { addPerson, deletePerson, mergePerson, peopleUsesQuery, restorePerson } from './people'
import {
  addReceiptLine,
  addToReceipt,
  changeReceiptHeader,
  closeReceipt,
  continueReceipt,
  startReceipt,
} from './receipts'
import type { ReceiptHeader } from './receipt-rows'
import { saveSetting } from './settings'
import { addShop, deleteShop, mergeShop, restoreShop, shopsUsesQuery } from './shops'
import { addTag, deleteTag, mergeTag, restoreTag, tagsUsesQuery } from './tags'
import { testDb } from './test-db'
import { addTransaction, changeTransaction } from './transactions'
import { deleteWallet, saveWallet } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx
let cash: string

beforeEach(async () => {
  tx = testDb()
  await tx.execute("INSERT INTO data_settings (id, value) VALUES ('main_currency', 'TMT')")
  cash = await saveWallet({ name: 'Cash', currency: 'TMT', openingBalance: 0 })
  // Not JSON, so a query that looks for the open header must not try to read it.
  await saveSetting('quick-line-text', 'bread 5')
})

const header = (extra: Partial<ReceiptHeader> = {}): ReceiptHeader => ({
  date: '2026-12-10',
  walletId: cash,
  shopId: null,
  eventId: null,
  personIds: [],
  tagIds: [],
  note: '',
  printedTotal: null,
  ...extra,
})

const draft = {
  date: '2026-12-10',
  walletId: '',
  amount: 1500,
  categoryId: null,
  itemId: null,
  personIds: [],
  eventId: null,
  shopId: null,
  tagIds: [],
  note: '',
  toFinish: false,
}

/** The line has nothing of the header but its date and shop, and is on `walletId`. */
const addLine = (walletId = cash) => addReceiptLine({ ...draft, walletId })

/** Returns the id of the receipt, which is closed again. */
const storeReceipt = async (extra: Partial<ReceiptHeader>) => {
  await startReceipt(header(extra))
  const { receipt_id: id } = await addLine()
  await closeReceipt()
  return id!
}

const openSetting = async () => {
  const row = await tx.getOptional<{ value: string }>(
    "SELECT value FROM settings WHERE id = 'open-receipt'",
  )
  return JSON.parse(row!.value) as ReceiptHeader
}

const usesOf = async (
  query: { compile: () => { sql: string; parameters: readonly unknown[] } },
  id: string,
) => {
  const { sql, parameters } = query.compile()
  const rows = await tx.getAll<{ id: string; uses: number; inHeader: number }>(sql, [...parameters])
  const { uses, inHeader } = rows.find((row) => row.id === id)!
  return { uses, inHeader }
}

const columns = [
  {
    noun: 'shop',
    add: addShop,
    merge: mergeShop,
    restore: restoreShop,
    key: 'shopId',
    column: 'shop_id',
  },
  {
    noun: 'event',
    add: addEvent,
    merge: mergeEvent,
    restore: restoreEvent,
    key: 'eventId',
    column: 'event_id',
  },
] as const

describe.each(columns)(
  'merging a $noun of a receipt header',
  ({ add, merge, restore, key, column }) => {
    const named = async () => {
      const rows = await tx.getAll<Record<string, string>>(`SELECT id, ${column} FROM receipts`)
      return Object.fromEntries(rows.map((row) => [row.id!, row[column]!])) as Record<
        string,
        string
      >
    }
    const onTransaction = async (id: string) => {
      const row = await tx.getOptional<Record<string, string>>(
        `SELECT ${column} FROM transactions WHERE id = ?`,
        [id],
      )
      return row![column]
    }

    it('moves the receipts, and undo moves exactly those back', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const moved = await storeReceipt({ [key]: old.id })
      const alreadyKept = await storeReceipt({ [key]: kept.id })

      const merged = await merge(old.id, kept.id)
      expect(await named()).toEqual({ [moved]: kept.id, [alreadyKept]: kept.id })

      const later = await storeReceipt({ [key]: kept.id })
      await restore(merged.row as never, merged.moved)
      expect(await named()).toEqual({
        [moved]: old.id,
        [alreadyKept]: kept.id,
        [later]: kept.id,
      })
    })

    it('moves the open header with no lines yet, and undo moves it back', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const typed = header({ [key]: old.id, note: 'from the paper' })
      await startReceipt(typed)

      const merged = await merge(old.id, kept.id)
      expect(await openSetting()).toEqual({ ...typed, [key]: kept.id })

      await restore(merged.row as never, merged.moved)
      expect(await openSetting()).toEqual(typed)
    })

    it('leaves another header opened since the merge alone on undo', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      await startReceipt(header({ [key]: old.id }))
      const merged = await merge(old.id, kept.id)
      const next = header({ [key]: kept.id, date: '2026-12-11' })
      await startReceipt(next)

      await restore(merged.row as never, merged.moved)
      expect(await openSetting()).toEqual(next)
    })

    it('leaves what was changed to another one since alone on undo', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const other = await add('Other')
      const id = await storeReceipt({ [key]: old.id })
      const { id: single } = await addTransaction({ ...draft, walletId: cash, [key]: old.id })
      const merged = await merge(old.id, kept.id)
      await continueReceipt(id)
      await changeReceiptHeader({ [key]: other.id })
      await changeTransaction(single, { [key]: other.id })

      await restore(merged.row as never, merged.moved)
      expect(await named()).toEqual({ [id]: other.id })
      expect(await onTransaction(single)).toBe(other.id)
    })
  },
)

it('leaves no receipt with two shops when a merge is undone after a line was added', async () => {
  const old = await addShop('Old')
  const kept = await addShop('Kept')
  const id = await storeReceipt({ shopId: old.id })
  const { id: single } = await addTransaction({ ...draft, walletId: cash, shopId: old.id })
  const { row, moved } = await mergeShop(old.id, kept.id)
  await continueReceipt(id)
  await addLine()
  await closeReceipt()
  // It had the old shop, and is now in a receipt that never had it.
  const other = await storeReceipt({ shopId: kept.id })
  await continueReceipt(other)
  await addToReceipt(single)

  await restoreShop(row, moved)
  const lines = await tx.getAll(
    `SELECT DISTINCT receipts.id, receipts.shop_id AS header, line.shop_id AS line
     FROM receipts JOIN transactions AS line ON line.receipt_id = receipts.id`,
  )
  expect(lines).toHaveLength(2)
  expect(lines).toContainEqual({ id, header: old.id, line: old.id })
  expect(lines).toContainEqual({ id: other, header: kept.id, line: kept.id })
})

const linked = [
  {
    noun: 'person',
    add: addPerson,
    merge: mergePerson,
    restore: restorePerson,
    key: 'personIds',
    table: 'receipt_people',
  },
  {
    noun: 'tag',
    add: addTag,
    merge: mergeTag,
    restore: restoreTag,
    key: 'tagIds',
    table: 'receipt_tags',
  },
] as const

describe.each(linked)(
  'merging a $noun of a receipt header',
  ({ add, merge, restore, key, table }) => {
    const column = table === 'receipt_people' ? 'person_id' : 'tag_id'
    const links = () => tx.getAll<Record<string, string>>(`SELECT * FROM ${table} ORDER BY id`)
    const namedOn = async (receiptId: string) => {
      const all = await links()
      return all.filter((link) => link.receipt_id === receiptId).map((link) => link[column])
    }

    it('moves the links, keeps one where a header had both, and undo restores both', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const onlyOld = await storeReceipt({ [key]: [old.id] })
      const both = await storeReceipt({ [key]: [old.id, kept.id] })
      const onlyKept = await storeReceipt({ [key]: [kept.id] })
      const before = await links()

      const { row, moved } = await merge(old.id, kept.id)
      expect(await namedOn(onlyOld)).toEqual([kept.id])
      expect(await namedOn(both)).toEqual([kept.id])
      expect(await namedOn(onlyKept)).toEqual([kept.id])

      await restore(row, moved)
      expect(await links()).toEqual(before)
    })

    it('does not bring back the link of a receipt that has gone since', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      await storeReceipt({ [key]: [old.id, kept.id] })
      const { row, moved } = await merge(old.id, kept.id)
      await tx.execute('DELETE FROM receipts')
      await tx.execute(`DELETE FROM ${table}`)

      await restore(row, moved)
      expect(await links()).toEqual([])
    })

    it('does not bring back the link where the kept one was removed since', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const other = await add('Other')
      const names = { [key]: [old.id, kept.id] }
      const id = await storeReceipt(names)
      const { id: single } = await addTransaction({ ...draft, walletId: cash, ...names })
      const { row, moved } = await merge(old.id, kept.id)
      await continueReceipt(id)
      await changeReceiptHeader({ [key]: [other.id] })
      await changeTransaction(single, { [key]: [other.id] })

      await restore(row, moved)
      expect(await namedOn(id)).toEqual([other.id])
      const onSingle = await tx.getAll(
        `SELECT ${column} AS other FROM transaction_${table.slice('receipt_'.length)} WHERE transaction_id = ?`,
        [single],
      )
      expect(onSingle).toEqual([{ other: other.id }])
    })

    it('keeps one in the open header with no lines yet, and undo restores both', async () => {
      const old = await add('Old')
      const kept = await add('Kept')
      const typed = header({ [key]: [old.id, kept.id] })
      await startReceipt(typed)

      const { row, moved } = await merge(old.id, kept.id)
      expect(await openSetting()).toEqual({ ...typed, [key]: [kept.id] })

      await restore(row, moved)
      expect(await openSetting()).toEqual(typed)
    })
  },
)

const deletes = [
  { noun: 'shop', add: addShop, remove: deleteShop, uses: shopsUsesQuery, key: 'shopId' },
  { noun: 'event', add: addEvent, remove: deleteEvent, uses: eventsUsesQuery, key: 'eventId' },
  { noun: 'person', add: addPerson, remove: deletePerson, uses: peopleUsesQuery, key: 'personIds' },
  { noun: 'tag', add: addTag, remove: deleteTag, uses: tagsUsesQuery, key: 'tagIds' },
] as const

describe.each(deletes)(
  'deleting a $noun of a receipt header',
  ({ noun, add, remove, uses, key }) => {
    const reason = `“Old” is in the header of a receipt. Merge it into another ${noun} first.`
    const using = (id: string) => ({ [key]: key.endsWith('Ids') ? [id] : id })

    it('is refused also when no line uses it, and the uses still count lines only', async () => {
      const old = await add('Old')
      await storeReceipt(using(old.id))
      await tx.execute('UPDATE transactions SET shop_id = NULL')

      await expect(remove(old.id)).rejects.toThrow(reason)
      expect(await usesOf(uses, old.id)).toEqual({ uses: 0, inHeader: 1 })
    })

    it('is refused while the open header with no lines yet uses it', async () => {
      const old = await add('Old')
      await startReceipt(header(using(old.id)))

      await expect(remove(old.id)).rejects.toThrow(reason)
      expect(await usesOf(uses, old.id)).toEqual({ uses: 0, inHeader: 1 })

      await closeReceipt()
      expect(await usesOf(uses, old.id)).toEqual({ uses: 0, inHeader: 0 })
      expect(await remove(old.id)).toEqual(old)
    })

    it('is allowed when receipts use only others', async () => {
      const old = await add('Old')
      const other = await add('Other')
      await storeReceipt(using(other.id))
      await startReceipt(header(using(other.id)))

      expect(await usesOf(uses, old.id)).toEqual({ uses: 0, inHeader: 0 })
      expect(await remove(old.id)).toEqual(old)
    })
  },
)

const expectWalletKept = async (id: string) => {
  await expect(deleteWallet(id)).rejects.toThrow(
    'This wallet is in the header of a receipt, so it cannot be deleted.',
  )
  await expect(
    saveWallet({ id, name: 'Card', currency: 'USD', openingBalance: 0 }),
  ).rejects.toThrow('The currency cannot change, because the wallet is in the header of a receipt.')
  // The name and the opening balance are still free.
  expect(await saveWallet({ id, name: 'My card', currency: 'TMT', openingBalance: 5 })).toBe(id)
}

describe('a wallet of a receipt header', () => {
  it('keeps its currency and cannot be deleted, also when every line has another wallet', async () => {
    const card = await saveWallet({ name: 'Card', currency: 'TMT', openingBalance: 0 })
    await startReceipt(header({ walletId: card }))
    await addLine(cash)
    await closeReceipt()
    await expectWalletKept(card)
  })

  it('does so too while the open header has no lines yet', async () => {
    const card = await saveWallet({ name: 'Card', currency: 'TMT', openingBalance: 0 })
    await startReceipt(header({ walletId: card }))
    await expectWalletKept(card)

    await closeReceipt()
    expect(await deleteWallet(card)).toMatchObject({ id: card })
  })
})
