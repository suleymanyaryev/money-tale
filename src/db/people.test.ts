import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { Named } from '@/shared/names/named'
import type { WriteTx } from './migrations'
import {
  addPerson,
  deletePerson,
  latestTransactionsOfPersonQuery,
  mergePerson,
  peopleQuery,
  peopleUsesQuery,
  restorePerson,
  savePerson,
} from './people'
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
  tx.getAll<Record<string, unknown>>('SELECT * FROM people ORDER BY created_at, name')

describe('adding a person', () => {
  it('stores the person and returns the row', async () => {
    const row = await addPerson('Wife')

    expect(row).toMatchObject({ name: 'Wife' })
    expect(row.created_at).toBe(row.updated_at)
    expect(await stored()).toEqual([row])
  })

  it('trims the name and keeps the letter case', async () => {
    const row = await addPerson('  My wife  ')
    expect(row.name).toBe('My wife')
  })

  it.each(['', ' '.repeat(3)])('refuses an empty name %j', async (name) => {
    await expect(addPerson(name)).rejects.toThrow(IntegrityError)
    await expect(addPerson(name)).rejects.toThrow('needs a name')
    expect(await stored()).toEqual([])
  })

  it.each(['wife', 'WIFE', ' Wife '])('refuses %j when Wife exists', async (name) => {
    await addPerson('Wife')

    await expect(addPerson(name)).rejects.toThrow(NameTakenError)
    expect(await stored()).toHaveLength(1)
  })

  it('compares names in any alphabet without regard to letter case', async () => {
    await addPerson('Жена')

    await expect(addPerson('ЖЕНА')).rejects.toThrow(NameTakenError)
    await expect(addPerson('жена')).rejects.toThrow('already has this name')
  })
})

describe('reading people', () => {
  it('lists every person', async () => {
    const wife = await addPerson('Wife')
    const { sql, parameters } = peopleQuery.compile()

    const rows = await tx.getAll<Named>(sql, [...parameters])
    expect(rows).toEqual([{ id: wife.id, name: 'Wife' }])
  })
})

const read = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM people WHERE id = ?', [id])

const run = <T>(query: { compile: () => { sql: string; parameters: readonly unknown[] } }) => {
  const { sql, parameters } = query.compile()
  return tx.getAll<T>(sql, [...parameters])
}

let counter = 0
const addTransaction = async (
  personIds: string[],
  { date = '2026-12-18', amount = 100, itemId = null as string | null } = {},
) => {
  const id = crypto.randomUUID()
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, ?, 'w', ?, 1, NULL, ?, '', 0, ?, 'now')",
    [id, date, amount, itemId, `created-${String(counter++).padStart(4, '0')}`],
  )
  for (const personId of personIds) {
    await tx.execute(
      'INSERT INTO transaction_people (id, transaction_id, person_id) VALUES (?, ?, ?)',
      [crypto.randomUUID(), id, personId],
    )
  }
  return id
}

const linksOf = async () => {
  const rows = await tx.getAll<{ id: string; transaction_id: string; person_id: string }>(
    'SELECT * FROM transaction_people ORDER BY id',
  )
  return rows
}

/** The people of each transaction, by transaction id. */
const peopleOfTransactions = async () => {
  const rows = await tx.getAll<{ transaction_id: string; person_id: string }>(
    'SELECT transaction_id, person_id FROM transaction_people ORDER BY person_id',
  )
  const result: Record<string, string[]> = {}
  for (const { transaction_id, person_id } of rows) {
    result[transaction_id] = [...(result[transaction_id] ?? []), person_id]
  }
  return result
}

describe('counting uses', () => {
  it('gives each person with the number of transactions that use them', async () => {
    const wife = await addPerson('Wife')
    const son = await addPerson('Son')
    await addTransaction([wife.id, son.id])
    await addTransaction([wife.id])

    const rows = await run<{ id: string; name: string; uses: number }>(peopleUsesQuery)
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: wife.id, name: 'Wife', uses: 2, inHeader: 0 },
        { id: son.id, name: 'Son', uses: 1, inHeader: 0 },
      ]),
    )
  })

  it('counts none for a person nothing uses', async () => {
    const wife = await addPerson('Wife')
    expect(await run(peopleUsesQuery)).toEqual([
      { id: wife.id, name: 'Wife', uses: 0, inHeader: 0 },
    ])
  })
})

describe('the latest transactions of a person', () => {
  it('gives the five newest, with date, signed amount, currency and what it was for', async () => {
    const wife = await addPerson('Wife')
    const other = await addPerson('Other')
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
      await addTransaction([wife.id], { date, amount: -2000, itemId: 'choc' })
    }
    await addTransaction([other.id], { date: '2026-12-20' })

    const rows = await run<Record<string, unknown>>(latestTransactionsOfPersonQuery(wife.id))
    expect(rows.map((row) => row.date)).toEqual([
      '2026-12-05',
      '2026-12-04',
      '2026-12-03',
      '2026-12-02',
      '2026-12-01',
    ])
    expect(rows[0]).toMatchObject({ amount: -2000, currency: 'USD', label: 'Chocolate' })
  })

  it('gives nothing for a person no transaction uses', async () => {
    const wife = await addPerson('Wife')
    expect(await run(latestTransactionsOfPersonQuery(wife.id))).toEqual([])
  })
})

describe('renaming a person', () => {
  it('stores the trimmed name and keeps the id', async () => {
    const wife = await addPerson('Wife')
    await savePerson({ id: wife.id, name: '  My wife ' })
    expect(await read(wife.id)).toMatchObject({ id: wife.id, name: 'My wife' })
  })

  it('allows a change of letter case of its own name', async () => {
    const wife = await addPerson('Wife')
    await savePerson({ id: wife.id, name: 'WIFE' })
    expect(await read(wife.id)).toMatchObject({ name: 'WIFE' })
  })

  it('refuses an empty name', async () => {
    const wife = await addPerson('Wife')
    await expect(savePerson({ id: wife.id, name: ' ' })).rejects.toThrow('needs a name')
  })

  it('refuses a name another person has, without regard to letter case', async () => {
    const wife = await addPerson('Wife')
    await addPerson('Son')
    await expect(savePerson({ id: wife.id, name: 'son' })).rejects.toThrow(NameTakenError)
    await expect(savePerson({ id: wife.id, name: 'son' })).rejects.toThrow(
      'Another person already has this name.',
    )
  })

  it('refuses a person who is gone', async () => {
    await expect(savePerson({ id: 'gone', name: 'Wife' })).rejects.toThrow('no longer exists')
  })
})

describe('merging a person', () => {
  it('removes the first, leaves the kept one as it was and returns the removed row', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const keptBefore = await read(mother.id)

    const result = await mergePerson(mom.id, mother.id)
    expect(result).toEqual({
      row: mom,
      moved: {
        keptId: mother.id,
        transactions: { ids: [], deletedLinks: [] },
        receipts: { ids: [], deletedLinks: [] },
      },
    })
    expect(await read(mom.id)).toBeNull()
    expect(await read(mother.id)).toEqual(keptBefore)
  })

  it('moves the link of a transaction that has only the removed person, keeping its id', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const onlyMom = await addTransaction([mom.id])
    const [link] = await linksOf()

    const { moved } = await mergePerson(mom.id, mother.id)
    expect(moved.transactions.ids).toEqual([link!.id])
    expect(moved.transactions.deletedLinks).toEqual([])
    expect(await linksOf()).toEqual([{ ...link, person_id: mother.id }])
    expect(await peopleOfTransactions()).toEqual({ [onlyMom]: [mother.id] })
  })

  it('leaves one link on a transaction that had both people', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const both = await addTransaction([mom.id, mother.id])
    const onlyMom = await addTransaction([mom.id])
    const onlyMother = await addTransaction([mother.id])
    const linksBefore = await linksOf()
    const bothLinkOfMom = linksBefore.find(
      (link) => link.transaction_id === both && link.person_id === mom.id,
    )!

    const { moved } = await mergePerson(mom.id, mother.id)
    expect(moved.transactions.deletedLinks).toEqual([bothLinkOfMom])
    expect(moved.transactions.ids).toHaveLength(1)
    expect(await peopleOfTransactions()).toEqual({
      [both]: [mother.id],
      [onlyMom]: [mother.id],
      [onlyMother]: [mother.id],
    })
  })

  it('does not touch a transaction of someone else', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const wife = await addPerson('Wife')
    const withWife = await addTransaction([wife.id, mom.id])

    await mergePerson(mom.id, mother.id)
    const afterMerge = await peopleOfTransactions()
    expect(afterMerge[withWife]).toEqual(
      [wife.id, mother.id].toSorted((a, b) => a.localeCompare(b)),
    )
  })

  it('refuses a person into itself', async () => {
    const { id } = await addPerson('Mom')
    await expect(mergePerson(id, id)).rejects.toThrow('cannot be merged into itself')
  })

  it('refuses a person who is gone on either side', async () => {
    const { id } = await addPerson('Mom')
    await expect(mergePerson('gone', id)).rejects.toThrow('no longer exists')
    await expect(mergePerson(id, 'gone')).rejects.toThrow('no longer exists')
  })
})

describe('undoing a merge', () => {
  it('puts the row back and every transaction as it was, also one that had both', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    await addTransaction([mom.id, mother.id])
    await addTransaction([mom.id])
    await addTransaction([mother.id])
    const before = await linksOf()
    const { row, moved } = await mergePerson(mom.id, mother.id)

    await restorePerson(row, moved)
    expect(await read(mom.id)).toEqual(mom)
    expect(await linksOf()).toEqual(before)
  })

  it('keeps a transaction entered after the merge with the kept person', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    await addTransaction([mom.id])
    const { row, moved } = await mergePerson(mom.id, mother.id)
    const later = await addTransaction([mother.id])

    await restorePerson(row, moved)
    const afterUndo = await peopleOfTransactions()
    expect(afterUndo[later]).toEqual([mother.id])
  })

  it('is refused, and moves nothing, when the name is used again', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const onOld = await addTransaction([mom.id])
    const { row, moved } = await mergePerson(mom.id, mother.id)
    await addPerson('MOM')

    await expect(restorePerson(row, moved)).rejects.toThrow(NameTakenError)
    expect(await peopleOfTransactions()).toEqual({ [onOld]: [mother.id] })
  })

  it('does not bring back the link of a transaction deleted since', async () => {
    const mom = await addPerson('Mom')
    const mother = await addPerson('Mother')
    const both = await addTransaction([mom.id, mother.id])
    const { row, moved } = await mergePerson(mom.id, mother.id)
    await tx.execute('DELETE FROM transaction_people WHERE transaction_id = ?', [both])
    await tx.execute('DELETE FROM transactions WHERE id = ?', [both])

    await restorePerson(row, moved)
    expect(await linksOf()).toEqual([])
  })
})

describe('deleting a person', () => {
  it('removes it and returns the row', async () => {
    const wife = await addPerson('Wife')
    expect(await deletePerson(wife.id)).toEqual(wife)
    expect(await read(wife.id)).toBeNull()
  })

  it('refuses a person a transaction uses, with the reason', async () => {
    const wife = await addPerson('Wife')
    await addTransaction([wife.id])
    await expect(deletePerson(wife.id)).rejects.toThrow(
      '“Wife” has transactions. Merge it into another person first.',
    )
    expect(await read(wife.id)).not.toBeNull()
  })

  it('refuses a person who is gone', async () => {
    await expect(deletePerson('gone')).rejects.toThrow('no longer exists')
  })

  it('is undone by restoring the row', async () => {
    const wife = await addPerson('Wife')
    await deletePerson(wife.id)
    await restorePerson(wife)
    expect(await read(wife.id)).toEqual(wife)
  })

  it('cannot be undone when the name is used again', async () => {
    const wife = await addPerson('Wife')
    await deletePerson(wife.id)
    await addPerson('wife')
    await expect(restorePerson(wife)).rejects.toThrow('Another person already has this name.')
  })
})
