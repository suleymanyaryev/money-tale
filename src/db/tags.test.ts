import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Named } from '@/shared/names/named'
import type { WriteTx } from './migrations'
import {
  addTag,
  deleteTag,
  latestTransactionsOfTagQuery,
  mergeTag,
  restoreTag,
  saveTag,
  tagsQuery,
  tagsUsesQuery,
} from './tags'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM tags ORDER BY created_at, name')

describe('adding a tag', () => {
  it('stores the tag and returns the row', async () => {
    const row = await addTag('home-ag')

    expect(row).toMatchObject({ name: 'home-ag' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addTag('  Home AG  ')
    expect(row.name).toBe('Home AG')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addTag(name)).rejects.toThrow(IntegrityError)
    await expect(addTag(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['home-ag', 'HOME-AG', ' Home-Ag '])('refuses %j when home-ag exists', async (name) => {
    await addTag('home-ag')

    await expect(addTag(name)).rejects.toThrow(NameTakenError)
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addTag('Дом')

    await expect(addTag('ДОМ')).rejects.toThrow(NameTakenError)
    await expect(addTag('дом')).rejects.toThrow('Another tag already has this name.')
  })

  it('allows a name that a person or an item already has', async () => {
    for (const table of ['people', 'items']) {
      await tx.execute(
        `INSERT INTO ${table} (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)`,
        [table, 'gift', 'now', 'now'],
      )
    }

    const row = await addTag('gift')
    expect(row.name).toBe('gift')
  })
})

describe('reading tags', () => {
  it('lists every tag', async () => {
    const home = await addTag('home-ag')
    const { sql, parameters } = tagsQuery.compile()

    const rows = await tx.getAll<Named>(sql, [...parameters])
    expect(rows).toEqual([{ id: home.id, name: 'home-ag' }])
  })
})

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM tags WHERE id = ?', [id])

const run = <T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}

let counter = 0
const addTransaction = async (
  tagIds: string[],
  { date = '2026-12-18', amount = 100, itemId = null as string | null } = {},
) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, ?, 'w', ?, 1, NULL, ?, '', 0, ?, 'now')",
    [id, date, amount, itemId, `created-${String(counter++).padStart(4, '0')}`],
  )
  for (const tagId of tagIds) {
    await tx.execute('INSERT INTO transaction_tags (id, transaction_id, tag_id) VALUES (?, ?, ?)', [
      crypto.randomUUID(),
      id,
      tagId,
    ])
  }
  return id
}

const linksOf = async () => {
  const rows = await tx.getAll<{ id: string; transaction_id: string; tag_id: string }>(
    'SELECT * FROM transaction_tags ORDER BY id',
  )
  return rows
}

/** The tags of each transaction, by transaction id. */
const tagsOfTransactions = async () => {
  const rows = await tx.getAll<{ transaction_id: string; tag_id: string }>(
    'SELECT transaction_id, tag_id FROM transaction_tags ORDER BY tag_id',
  )
  const result: Record<string, string[]> = {}
  for (const { transaction_id, tag_id } of rows) {
    result[transaction_id] = [...(result[transaction_id] ?? []), tag_id]
  }
  return result
}

describe('counting uses', () => {
  it('gives each tag with the number of transactions that use them', async () => {
    const work = await addTag('Work')
    const gift = await addTag('Gift')
    await addTransaction([work.id, gift.id])
    await addTransaction([work.id])

    const rows = await run<{ id: string; name: string; uses: number }>(tagsUsesQuery)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: work.id, name: 'Work', uses: 2, inHeader: 0 },
        { id: gift.id, name: 'Gift', uses: 1, inHeader: 0 },
      ]),
    )
  })

  it('counts none for a tag nothing uses', async () => {
    const work = await addTag('Work')
    expect(await run(tagsUsesQuery)).toEqual([{ id: work.id, name: 'Work', uses: 0, inHeader: 0 }])
  })
})

describe('the latest transactions of a tag', () => {
  it('gives the five newest, with date, signed amount, currency and what it was for', async () => {
    const work = await addTag('Work')
    const other = await addTag('Other')
    await tx.execute(
      "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'USD', 0, 0, 0, 'now', 'now')",
    )
    await tx.execute(
      "INSERT INTO items (id, name, parent_id, created_at, updated_at) VALUES ('choc', 'Chocolate', NULL, 'now', 'now')",
    )
    const dates = [
      '2026-12-01',
      '2026-12-03',
      '2026-12-02',
      '2026-12-05',
      '2026-12-04',
      '2026-11-30',
    ]
    for (const date of dates) {
      await addTransaction([work.id], { date, amount: -2000, itemId: 'choc' })
    }
    await addTransaction([other.id], { date: '2026-12-20' })

    const rows = await run<Record<string, unknown>>(latestTransactionsOfTagQuery(work.id))
    expect(rows.map((row) => row.date)).toEqual([
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ])
    expect(rows[0]).toMatchObject({ amount: -2000, currency: 'USD', label: 'Chocolate' })
  })

  it('gives nothing for a tag no transaction uses', async () => {
    const work = await addTag('Work')
    expect(await run(latestTransactionsOfTagQuery(work.id))).toEqual([])
  })
})

describe('renaming a tag', () => {
  it('stores the trimmed name and keeps the id', async () => {
    const work = await addTag('Work')
    await saveTag({ id: work.id, name: '  My work ' })
    expect(await read(work.id)).toMatchObject({ id: work.id, name: 'My work' })
  })

  it('allows a change of letter case of its own name', async () => {
    const work = await addTag('Work')
    await saveTag({ id: work.id, name: 'WORK' })
    expect(await read(work.id)).toMatchObject({ name: 'WORK' })
  })

  it('refuses an empty name', async () => {
    const work = await addTag('Work')
    await expect(saveTag({ id: work.id, name: ' ' })).rejects.toThrow('needs a name')
  })

  it('refuses a name another tag has, without regard to letter case', async () => {
    const work = await addTag('Work')
    await addTag('Gift')
    await expect(saveTag({ id: work.id, name: 'gift' })).rejects.toThrow(NameTakenError)
    await expect(saveTag({ id: work.id, name: 'gift' })).rejects.toThrow(
      'Another tag already has this name.',
    )
  })

  it('refuses a tag who is gone', async () => {
    await expect(saveTag({ id: 'gone', name: 'Work' })).rejects.toThrow('no longer exists')
  })
})

describe('merging a tag', () => {
  it('removes the first, leaves the kept one as it was and returns the removed row', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const keptBefore = await read(homeag.id)

    const result = await mergeTag(home.id, homeag.id)
    expect(result).toEqual({
      row: home,
      moved: {
        keptId: homeag.id,
        transactions: { ids: [], deletedLinks: [] },
        receipts: { ids: [], deletedLinks: [] },
      },
    })
    expect(await read(home.id)).toBeNull()
    expect(await read(homeag.id)).toEqual(keptBefore)
  })

  it('moves the link of a transaction that has only the removed tag, keeping its id', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const onlyHome = await addTransaction([home.id])
    const [link] = await linksOf()

    const { moved } = await mergeTag(home.id, homeag.id)
    expect(moved.transactions.ids).toEqual([link!.id])
    expect(moved.transactions.deletedLinks).toEqual([])
    expect(await linksOf()).toEqual([{ ...link, tag_id: homeag.id }])
    expect(await tagsOfTransactions()).toEqual({ [onlyHome]: [homeag.id] })
  })

  it('leaves one link on a transaction that had both tags', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const both = await addTransaction([home.id, homeag.id])
    const onlyHome = await addTransaction([home.id])
    const onlyHomeAg = await addTransaction([homeag.id])
    const linksBefore = await linksOf()
    const bothLinkOfHome = linksBefore.find(
      (link) => link.transaction_id === both && link.tag_id === home.id,
    )!

    const { moved } = await mergeTag(home.id, homeag.id)
    expect(moved.transactions.deletedLinks).toEqual([bothLinkOfHome])
    expect(moved.transactions.ids).toHaveLength(1)
    expect(await tagsOfTransactions()).toEqual({
      [both]: [homeag.id],
      [onlyHome]: [homeag.id],
      [onlyHomeAg]: [homeag.id],
    })
  })

  it('does not touch a transaction of someone else', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const work = await addTag('Work')
    const withWork = await addTransaction([work.id, home.id])

    await mergeTag(home.id, homeag.id)
    const afterMerge = await tagsOfTransactions()
    expect(afterMerge[withWork]).toEqual(
      [work.id, homeag.id].toSorted((a, b) => a.localeCompare(b)),
    )
  })

  it('refuses a tag into itself', async () => {
    const { id } = await addTag('Home')
    await expect(mergeTag(id, id)).rejects.toThrow('cannot be merged into itself')
  })

  it('refuses a tag who is gone on either side', async () => {
    const { id } = await addTag('Home')
    await expect(mergeTag('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergeTag(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the row back and every transaction as it was, also one that had both', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    await addTransaction([home.id, homeag.id])
    await addTransaction([home.id])
    await addTransaction([homeag.id])
    const before = await linksOf()
    const { row, moved } = await mergeTag(home.id, homeag.id)

    await restoreTag(row, moved)
    expect(await read(home.id)).toEqual(home)
    expect(await linksOf()).toEqual(before)
  })

  it('keeps a transaction entered after the merge with the kept tag', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    await addTransaction([home.id])
    const { row, moved } = await mergeTag(home.id, homeag.id)
    const later = await addTransaction([homeag.id])

    await restoreTag(row, moved)
    const afterUndo = await tagsOfTransactions()
    expect(afterUndo[later]).toEqual([homeag.id])
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const onOld = await addTransaction([home.id])
    const { row, moved } = await mergeTag(home.id, homeag.id)
    await addTag('HOME')

    await expect(restoreTag(row, moved)).rejects.toThrow(NameTakenError)
    expect(await tagsOfTransactions()).toEqual({ [onOld]: [homeag.id] })
  })

  it('does not bring back the link of a transaction deleted since', async () => {
    const home = await addTag('Home')
    const homeag = await addTag('HomeAg')
    const both = await addTransaction([home.id, homeag.id])
    const { row, moved } = await mergeTag(home.id, homeag.id)
    await tx.execute('DELETE FROM transaction_tags WHERE transaction_id = ?', [both])
    await tx.execute('DELETE FROM transactions WHERE id = ?', [both])

    await restoreTag(row, moved)
    expect(await linksOf()).toEqual([])
  })
})

describe('deleting a tag', () => {
  it('removes it and returns the row', async () => {
    const work = await addTag('Work')
    expect(await deleteTag(work.id)).toEqual(work)
    expect(await read(work.id)).toBeNull()
  })

  it('refuses a tag a transaction uses, with the reason', async () => {
    const work = await addTag('Work')
    await addTransaction([work.id])
    await expect(deleteTag(work.id)).rejects.toThrow(
      '“Work” has transactions. Merge it into another tag first.',
    )
    expect(await read(work.id)).not.toBeNull()
  })

  it('refuses a tag who is gone', async () => {
    await expect(deleteTag('gone')).rejects.toThrow('no longer exists')
  })

  it('is undone by restoring the row', async () => {
    const work = await addTag('Work')
    await deleteTag(work.id)
    await restoreTag(work)
    expect(await read(work.id)).toEqual(work)
  })

  it('cannot be undone when the name is used again', async () => {
    const work = await addTag('Work')
    await deleteTag(work.id)
    await addTag('work')
    await expect(restoreTag(work)).rejects.toThrow('Another tag already has this name.')
  })
})
