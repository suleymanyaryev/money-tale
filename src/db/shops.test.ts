import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Named } from '@/shared/names/named'
import type { WriteTx } from './migrations'
import {
  addShop,
  deleteShop,
  latestTransactionsOfShopQuery,
  mergeShop,
  restoreShop,
  saveShop,
  shopsQuery,
  shopsUsesQuery,
} from './shops'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(() => {
  tx = testDb()
})

const stored = () =>
  tx.getAll<Record<string, unknown>>('SELECT * FROM shops ORDER BY created_at, name')

describe('adding a shop', () => {
  it('stores the shop and returns the row', async () => {
    const row = await addShop('Ak gaya')

    expect(row).toMatchObject({ name: 'Ak gaya' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addShop('  Ak gaya  ')
    expect(row.name).toBe('Ak gaya')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addShop(name)).rejects.toThrow(IntegrityError)
    await expect(addShop(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['ak gaya', 'AK GAYA', ' Ak gaya '])('refuses %j when Ak gaya exists', async (name) => {
    await addShop('Ak gaya')

    await expect(addShop(name)).rejects.toThrow(NameTakenError)
    await expect(addShop(name)).rejects.toThrow('Another shop already has this name.')
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addShop('Ак гая')

    await expect(addShop('АК ГАЯ')).rejects.toThrow(NameTakenError)
  })
})

describe('reading shops', () => {
  it('lists every shop', async () => {
    const shop = await addShop('Ak gaya')
    const { sql, parameters } = shopsQuery.compile()

    const rows = await tx.getAll<Named>(sql, [...parameters])
    expect(rows).toEqual([{ id: shop.id, name: 'Ak gaya' }])
  })
})

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM shops WHERE id = ?', [id])

const run = <T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}

let counter = 0
const addTransaction = async (
  shopId: string | null,
  { date = '2026-12-18', amount = 100, itemId = null as string | null } = {},
) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, shop_id, note, to_finish, created_at, updated_at) VALUES (?, ?, 'w', ?, 1, NULL, ?, ?, '', 0, ?, 'before')",
    [id, date, amount, itemId, shopId, `created-${String(counter++).padStart(4, '0')}`],
  )
  return id
}

const shopOf = async (transactionId: string) =>
  (await tx.getOptional<{ shop_id: string | null }>(
    'SELECT shop_id FROM transactions WHERE id = ?',
    [transactionId],
  ))!.shop_id

describe('counting uses', () => {
  it('gives each shop with the number of transactions that use it', async () => {
    const bazaar = await addShop('Bereket bazaar')
    const gaya = await addShop('Ak gaya')
    await addTransaction(bazaar.id)
    await addTransaction(bazaar.id)
    await addTransaction(null)

    const rows = await run<{ id: string; name: string; uses: number }>(shopsUsesQuery)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: bazaar.id, name: 'Bereket bazaar', uses: 2, inHeader: 0 },
        { id: gaya.id, name: 'Ak gaya', uses: 0, inHeader: 0 },
      ]),
    )
  })
})

describe('the latest transactions of a shop', () => {
  it('gives the five newest, with date, signed amount, currency and what it was for', async () => {
    const bazaar = await addShop('Bereket bazaar')
    const other = await addShop('Ak gaya')
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'USD', 0, 0, 0, 'now', 'now')",
    )
    await tx.execute(
      "INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES ('choc', 'Chocolate', NULL, 'now', 'now')",
    )
    for (const date of [
      '2026-12-01',
      '2026-12-03',
      '2026-12-02',
      '2026-12-05',
      '2026-12-04',
      '2026-11-30',
    ]) {
      await addTransaction(bazaar.id, { date, amount: -2000, itemId: 'choc' })
    }
    await addTransaction(other.id, { date: '2026-12-20' })

    const rows = await run<Record<string, unknown>>(latestTransactionsOfShopQuery(bazaar.id))
    expect(rows.map((row) => row.date)).toEqual([
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ])
    expect(rows[0]).toMatchObject({ amount: -2000, currency: 'USD', label: 'Chocolate' })
  })

  it('gives nothing for a shop no transaction uses', async () => {
    const bazaar = await addShop('Bereket bazaar')
    expect(await run(latestTransactionsOfShopQuery(bazaar.id))).toEqual([])
  })
})

describe('renaming a shop', () => {
  it('stores the trimmed name and keeps the id', async () => {
    const bazaar = await addShop('Bereket bazaar')
    await saveShop({ id: bazaar.id, name: '  Bereket ' })
    expect(await read(bazaar.id)).toMatchObject({ id: bazaar.id, name: 'Bereket' })
  })

  it('allows a change of letter case of its own name', async () => {
    const bazaar = await addShop('Bereket')
    await saveShop({ id: bazaar.id, name: 'BEREKET' })
    expect(await read(bazaar.id)).toMatchObject({ name: 'BEREKET' })
  })

  it('refuses an empty name', async () => {
    const bazaar = await addShop('Bereket')
    await expect(saveShop({ id: bazaar.id, name: ' ' })).rejects.toThrow('needs a name')
  })

  it('refuses a name another shop has, without regard to letter case', async () => {
    const bazaar = await addShop('Bereket')
    await addShop('Ak gaya')
    await expect(saveShop({ id: bazaar.id, name: 'AK GAYA' })).rejects.toThrow(NameTakenError)
    await expect(saveShop({ id: bazaar.id, name: 'ak gaya' })).rejects.toThrow(
      'Another shop already has this name.',
    )
  })

  it('refuses a shop who is gone', async () => {
    await expect(saveShop({ id: 'gone', name: 'Bereket' })).rejects.toThrow('no longer exists')
  })
})

describe('merging a shop', () => {
  it('removes the first, leaves the kept one as it was and returns the removed row', async () => {
    const old = await addShop('Bereket')
    const kept = await addShop('Bereket bazaar')
    const keptBefore = await read(kept.id)

    expect(await mergeShop(old.id, kept.id)).toEqual({
      row: old,
      moved: { keptId: kept.id, transactions: [], receipts: [] },
    })
    expect(await read(old.id)).toBeNull()
    expect(await read(kept.id)).toEqual(keptBefore)
  })

  it('moves every transaction of the removed shop and returns their ids', async () => {
    const old = await addShop('Bereket')
    const kept = await addShop('Bereket bazaar')
    const other = await addShop('Ak gaya')
    const a = await addTransaction(old.id)
    const b = await addTransaction(old.id)
    const onKept = await addTransaction(kept.id)
    const onOther = await addTransaction(other.id)
    const none = await addTransaction(null)

    const { moved } = await mergeShop(old.id, kept.id)
    expect(moved.transactions).toHaveLength(2)
    expect(moved.transactions).toEqual(expect.arrayContaining([a, b]))
    expect(await Promise.all([a, b, onKept, onOther, none].map((id) => shopOf(id)))).toEqual([
      kept.id,
      kept.id,
      kept.id,
      other.id,
      null,
    ])
  })

  it('refuses a shop into itself', async () => {
    const { id } = await addShop('Bereket')
    await expect(mergeShop(id, id)).rejects.toThrow('cannot be merged into itself')
  })

  it('refuses a shop that is gone on either side', async () => {
    const { id } = await addShop('Bereket')
    await expect(mergeShop('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergeShop(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the row back and moves exactly the same transactions back', async () => {
    const old = await addShop('Bereket')
    const kept = await addShop('Bereket bazaar')
    const onOld = await addTransaction(old.id)
    const alreadyKept = await addTransaction(kept.id)
    const { row, moved } = await mergeShop(old.id, kept.id)

    await restoreShop(row, moved)
    expect(await read(old.id)).toEqual(old)
    expect(await shopOf(onOld)).toBe(old.id)
    expect(await shopOf(alreadyKept)).toBe(kept.id)
  })

  it('leaves a transaction entered on the kept shop after the merge with it', async () => {
    const old = await addShop('Bereket')
    const kept = await addShop('Bereket bazaar')
    await addTransaction(old.id)
    const { row, moved } = await mergeShop(old.id, kept.id)
    const later = await addTransaction(kept.id)

    await restoreShop(row, moved)
    expect(await shopOf(later)).toBe(kept.id)
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const old = await addShop('Bereket')
    const kept = await addShop('Bereket bazaar')
    const onOld = await addTransaction(old.id)
    const { row, moved } = await mergeShop(old.id, kept.id)
    await addShop('BEREKET')

    await expect(restoreShop(row, moved)).rejects.toThrow(NameTakenError)
    expect(await shopOf(onOld)).toBe(kept.id)
  })
})

describe('deleting a shop', () => {
  it('removes it and returns the row', async () => {
    const bazaar = await addShop('Bereket')
    expect(await deleteShop(bazaar.id)).toEqual(bazaar)
    expect(await read(bazaar.id)).toBeNull()
  })

  it('refuses a shop a transaction uses, with the reason', async () => {
    const bazaar = await addShop('Bereket')
    await addTransaction(bazaar.id)
    await expect(deleteShop(bazaar.id)).rejects.toThrow(
      '“Bereket” has transactions. Merge it into another shop first.',
    )
    expect(await read(bazaar.id)).not.toBeNull()
  })

  it('refuses a shop that is gone', async () => {
    await expect(deleteShop('gone')).rejects.toThrow('no longer exists')
  })

  it('is undone by restoring the row', async () => {
    const bazaar = await addShop('Bereket')
    await deleteShop(bazaar.id)
    await restoreShop(bazaar)
    expect(await read(bazaar.id)).toEqual(bazaar)
  })

  it('cannot be undone when the name is used again', async () => {
    const bazaar = await addShop('Bereket')
    await deleteShop(bazaar.id)
    await addShop('bereket')
    await expect(restoreShop(bazaar)).rejects.toThrow('Another shop already has this name.')
  })
})
