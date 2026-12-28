import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Named } from '@/shared/names/named'
import { runMigrations, type WriteTx } from './migrations'
import { testDb } from './test-db'
import {
  addUnit,
  deleteUnit,
  latestTransactionsOfUnitQuery,
  mergeUnit,
  restoreUnit,
  saveUnit,
  unitsQuery,
  unitsUsesQuery,
} from './units'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

beforeEach(async () => {
  tx = testDb()
  await runMigrations(tx)
})

const listed = async () => {
  const { sql, parameters } = unitsQuery.compile()
  const rows = await tx.getAll<Named>(sql, [...parameters])
  return rows.map(({ name }) => name)
}

describe('adding a unit', () => {
  it('stores a counted unit beside the measures and returns the row', async () => {
    const row = await addUnit(' Pack ')

    expect(row).toMatchObject({ name: 'Pack' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await tx.getOptional('SELECT * FROM units WHERE id = ?', [row.id])).toEqual(row)
    expect(await listed()).toEqual(['g', 'kg', 'l', 'm', 'm2', 'ml', 'Pack'])
  })

  it('refuses an empty name', async () => {
    await expect(addUnit(' ')).rejects.toThrow(IntegrityError)
    await expect(addUnit(' ')).rejects.toThrow('A unit needs a name')
  })

  it.each(['big pack', 'pack(40', 'item)', '40', ';', 'pack:'])(
    'refuses %j, which the quick line could not read as one word',
    async (name) => {
      await expect(addUnit(name)).rejects.toThrow('must be one word')
      expect(await listed()).toHaveLength(6)
    },
  )

  it.each(['pack', 'PACK', 'KG'])('refuses %j when a unit has that name', async (name) => {
    await addUnit('Pack')

    await expect(addUnit(name)).rejects.toThrow(NameTakenError)
    await expect(addUnit(name)).rejects.toThrow('Another unit already has this name.')
    expect(await listed()).toHaveLength(7)
  })
})

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM units WHERE id = ?', [id])

const run = <T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}

const addTransaction = async (
  unitId: string,
  sizeUnitId: string | null = null,
  date = '2026-12-18',
) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, note, to_finish, created_at, updated_at, quantity, unit_id, size_quantity, size_unit_id) VALUES (?, ?, 'w', -100, 1, '', 0, 'now', 'now', 2000, ?, ?, ?)",
    [id, date, unitId, sizeUnitId && 40_000, sizeUnitId],
  )
  return id
}

const unitsOf = (id: string) =>
  tx.getOptional(
    'SELECT unit_id AS unit, size_unit_id AS sizeUnit FROM transactions WHERE id = ?',
    [id],
  )

const addProduct = async (unitId: string, sizeUnitId: string | null = null) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO products (id, name, item_id, unit_id, size_quantity, size_unit_id, created_at, updated_at) VALUES (?, ?, 'powder', ?, ?, ?, 'now', 'now')",
    [id, id, unitId, sizeUnitId && 3000, sizeUnitId],
  )
  return id
}

const unitsOfProduct = (id: string) =>
  tx.getOptional('SELECT unit_id AS unit, size_unit_id AS sizeUnit FROM products WHERE id = ?', [
    id,
  ])

describe('a unit that a product uses', () => {
  it('counts the usual unit and the usual size unit, and says how many are of products', async () => {
    const pack = await addUnit('pack')
    const item = await addUnit('item')
    await addProduct(pack.id, item.id)
    await addProduct(pack.id)
    await addTransaction(item.id)

    expect(await run(unitsUsesQuery)).toEqual(
      expect.arrayContaining([
        { id: pack.id, name: 'pack', uses: 2, productUses: 2, builtIn: 0 },
        { id: item.id, name: 'item', uses: 2, productUses: 1, builtIn: 0 },
      ]),
    )
  })

  it('moves with a merge and back with its undo', async () => {
    const pak = await addUnit('pak')
    const pack = await addUnit('pack')
    const usual = await addProduct(pak.id, 'kg')
    const sized = await addProduct(pack.id, pak.id)

    const { row, moved } = await mergeUnit(pak.id, pack.id)
    expect(await unitsOfProduct(usual)).toEqual({ unit: pack.id, sizeUnit: 'kg' })
    expect(await unitsOfProduct(sized)).toEqual({ unit: pack.id, sizeUnit: pack.id })

    await restoreUnit(row, moved)
    expect(await unitsOfProduct(usual)).toEqual({ unit: pak.id, sizeUnit: 'kg' })
    expect(await unitsOfProduct(sized)).toEqual({ unit: pack.id, sizeUnit: pak.id })
  })

  it('cannot be deleted, with the reason', async () => {
    const pack = await addUnit('pack')
    const item = await addUnit('item')
    await addProduct(pack.id, item.id)

    await expect(deleteUnit(pack.id)).rejects.toThrow(
      '“pack” is used by a product. Merge it into another unit first.',
    )
    await expect(deleteUnit(item.id)).rejects.toThrow('“item” is used by a product.')
    expect(await listed()).toHaveLength(8)
  })
})

describe('counting uses', () => {
  it('counts the units and the size units of transactions, and marks the measures', async () => {
    const pack = await addUnit('pack')
    const item = await addUnit('item')
    const bottle = await addUnit('bottle')
    await addTransaction(pack.id, item.id)
    await addTransaction(pack.id, 'kg')
    await addTransaction(item.id)
    await addTransaction('kg')

    const rows = await run<{ id: string }>(unitsUsesQuery)
    expect(rows).toHaveLength(9)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: pack.id, name: 'pack', uses: 2, productUses: 0, builtIn: 0 },
        { id: item.id, name: 'item', uses: 2, productUses: 0, builtIn: 0 },
        { id: bottle.id, name: 'bottle', uses: 0, productUses: 0, builtIn: 0 },
        { id: 'kg', name: 'kg', uses: 2, productUses: 0, builtIn: 1 },
        { id: 'm2', name: 'm2', uses: 0, productUses: 0, builtIn: 1 },
      ]),
    )
  })
})

describe('the latest transactions of a unit', () => {
  it('gives those that count in it and those with a size in it, newest first', async () => {
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'TMT', 0, 0, 0, 'now', 'now')",
    )
    const pack = await addUnit('pack')
    const item = await addUnit('item')
    const counted = await addTransaction(item.id, null, '2026-12-01')
    const sized = await addTransaction(pack.id, item.id, '2026-12-02')
    await addTransaction(pack.id, 'kg', '2026-12-03')

    const rows = await run<{ id: string }>(latestTransactionsOfUnitQuery(item.id))
    expect(rows.map(({ id }) => id)).toEqual([sized, counted])
  })
})

describe('renaming a unit', () => {
  it('stores the trimmed name under the same id, so every transaction has it', async () => {
    const pak = await addUnit('pak')
    await saveUnit({ id: pak.id, name: ' pack ' })
    expect(await read(pak.id)).toMatchObject({ id: pak.id, name: 'pack' })
  })

  it('allows a change of letter case of its own name', async () => {
    const pack = await addUnit('pack')
    await saveUnit({ id: pack.id, name: 'Pack' })
    expect(await read(pack.id)).toMatchObject({ name: 'Pack' })
  })

  it.each(['ITEM', 'KG'])('refuses %j, which another unit has', async (name) => {
    const pack = await addUnit('pack')
    await addUnit('item')
    await expect(saveUnit({ id: pack.id, name })).rejects.toThrow(NameTakenError)
    expect(await read(pack.id)).toEqual(pack)
  })

  it('refuses a name of two words', async () => {
    const pack = await addUnit('pack')
    await expect(saveUnit({ id: pack.id, name: 'big pack' })).rejects.toThrow('must be one word')
  })

  it('refuses a measure and a unit that is gone', async () => {
    await expect(saveUnit({ id: 'kg', name: 'kilo' })).rejects.toThrow(
      '“kg” is built in and cannot be changed.',
    )
    expect(await read('kg')).toMatchObject({ name: 'kg' })
    await expect(saveUnit({ id: 'gone', name: 'pack' })).rejects.toThrow('no longer exists')
  })
})

describe('merging a unit', () => {
  it('moves every use to the kept unit, removes the first and leaves other units alone', async () => {
    const pak = await addUnit('pak')
    const pack = await addUnit('pack')
    const box = await addUnit('box')
    const counted = await addTransaction(pak.id, 'kg')
    const sized = await addTransaction(box.id, pak.id)
    const both = await addTransaction(pak.id, pak.id)

    expect(await mergeUnit(pak.id, pack.id)).toMatchObject({ row: pak })
    expect(await read(pak.id)).toBeNull()
    expect(await read(pack.id)).toEqual(pack)
    expect(await unitsOf(counted)).toEqual({ unit: pack.id, sizeUnit: 'kg' })
    expect(await unitsOf(sized)).toEqual({ unit: box.id, sizeUnit: pack.id })
    expect(await unitsOf(both)).toEqual({ unit: pack.id, sizeUnit: pack.id })
  })

  it('refuses a measure on either side', async () => {
    const pack = await addUnit('pack')
    const id = await addTransaction(pack.id)

    await expect(mergeUnit(pack.id, 'kg')).rejects.toThrow('“kg” is built in')
    await expect(mergeUnit('kg', pack.id)).rejects.toThrow('“kg” is built in')
    await expect(mergeUnit('g', 'kg')).rejects.toThrow(IntegrityError)
    expect(await unitsOf(id)).toEqual({ unit: pack.id, sizeUnit: null })
    expect(await listed()).toHaveLength(7)
  })

  it('refuses a unit into itself, and one that is gone on either side', async () => {
    const { id } = await addUnit('pack')
    await expect(mergeUnit(id, id)).rejects.toThrow('cannot be merged into itself')
    await expect(mergeUnit('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergeUnit(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the unit and every use back, and leaves what already had the kept unit', async () => {
    const pak = await addUnit('pak')
    const pack = await addUnit('pack')
    const counted = await addTransaction(pak.id, pack.id)
    const sized = await addTransaction(pack.id, pak.id)
    const kept = await addTransaction(pack.id, pack.id)
    const { row, moved } = await mergeUnit(pak.id, pack.id)
    const later = await addTransaction(pack.id)

    await restoreUnit(row, moved)
    expect(await read(pak.id)).toEqual(pak)
    expect(await unitsOf(counted)).toEqual({ unit: pak.id, sizeUnit: pack.id })
    expect(await unitsOf(sized)).toEqual({ unit: pack.id, sizeUnit: pak.id })
    expect(await unitsOf(kept)).toEqual({ unit: pack.id, sizeUnit: pack.id })
    expect(await unitsOf(later)).toEqual({ unit: pack.id, sizeUnit: null })
  })

  it('leaves a transaction that was given another unit since', async () => {
    const pak = await addUnit('pak')
    const pack = await addUnit('pack')
    const id = await addTransaction(pak.id)
    const { row, moved } = await mergeUnit(pak.id, pack.id)
    await tx.execute("UPDATE transactions SET unit_id = 'kg' WHERE id = ?", [id])

    await restoreUnit(row, moved)
    expect(await unitsOf(id)).toEqual({ unit: 'kg', sizeUnit: null })
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const pak = await addUnit('pak')
    const pack = await addUnit('pack')
    const id = await addTransaction(pak.id)
    const { row, moved } = await mergeUnit(pak.id, pack.id)
    await addUnit('PAK')

    await expect(restoreUnit(row, moved)).rejects.toThrow(NameTakenError)
    expect(await unitsOf(id)).toEqual({ unit: pack.id, sizeUnit: null })
  })
})

describe('deleting a unit', () => {
  it('removes it, and restoring puts it back', async () => {
    const pack = await addUnit('pack')
    expect(await deleteUnit(pack.id)).toEqual(pack)
    expect(await read(pack.id)).toBeNull()

    await restoreUnit(pack)
    expect(await read(pack.id)).toEqual(pack)
  })

  it('refuses a unit that a transaction counts in or has a size in, with the reason', async () => {
    const pack = await addUnit('pack')
    const item = await addUnit('item')
    await addTransaction(pack.id, item.id)

    await expect(deleteUnit(pack.id)).rejects.toThrow(
      '“pack” has transactions. Merge it into another unit first.',
    )
    await expect(deleteUnit(item.id)).rejects.toThrow('“item” has transactions.')
    expect(await listed()).toHaveLength(8)
  })

  it('refuses a measure, also one that nothing uses, and a unit that is gone', async () => {
    await expect(deleteUnit('m2')).rejects.toThrow('“m2” is built in and cannot be changed.')
    await expect(deleteUnit('gone')).rejects.toThrow('no longer exists')
  })

  it('cannot be undone when the name is used again', async () => {
    const pack = await addUnit('pack')
    await deleteUnit(pack.id)
    await addUnit('Pack')
    await expect(restoreUnit(pack)).rejects.toThrow('Another unit already has this name.')
  })
})
