import { sql } from 'kysely'
import { db, powerSync } from './database'
import { assertExists, assertUnique } from './integrity'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { Database } from './schema'

type PersonRow = Database['people']
type PersonLink = Database['transaction_people']

export const peopleQuery = db.selectFrom('people').select(['id', 'name'])

export const peopleUsesQuery = db
  .selectFrom('people')
  .select([
    'id',
    'name',
    sql<number>`(SELECT count(*) FROM transaction_people WHERE person_id = people.id)`.as('uses'),
  ])

/** The label is the item, or the category when there is none. */
export const latestTransactionsOfPersonQuery = (personId: string) =>
  db
    .selectFrom('transaction_people as link')
    .innerJoin('transactions as t', 't.id', 'link.transaction_id')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .leftJoin('items as i', 'i.id', 't.item_id')
    .leftJoin('categories as c', 'c.id', 't.category_id')
    .select([
      't.id',
      't.date',
      't.amount',
      'w.currency',
      sql<string | null>`coalesce(i.name, c.name)`.as('label'),
    ])
    .where('link.person_id', '=', personId)
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .limit(5)

/** Made only by choosing "Create …" in the suggestions. */
export async function addPerson(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A person needs a name')
  }

  return powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, trimmed)
    const now = new Date().toISOString()
    const row: PersonRow = {
      id: crypto.randomUUID(),
      name: trimmed,
      created_at: now,
      updated_at: now,
    }
    await insertRow(tx, row)
    return row
  })
}

export async function savePerson({ id, name }: { id: string; name: string }) {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new IntegrityError('A person needs a name')
  }

  await powerSync.writeTransaction(async (tx) => {
    await assertExists(tx, 'people', id, 'The person')
    await assertNameFree(tx, trimmed, id)
    await tx.execute('UPDATE people SET name = ?, updated_at = ? WHERE id = ?', [
      trimmed,
      new Date().toISOString(),
      id,
    ])
  })
}

async function readPerson(tx: WriteTx, id: string) {
  await assertExists(tx, 'people', id, 'The person')
  return (await tx.getOptional<PersonRow>('SELECT * FROM people WHERE id = ?', [id]))!
}

/**
 * The removed row, the ids of the links that moved to the kept person and the link rows that were
 * deleted because the transaction already had the kept person, so that `restorePerson` can undo it.
 */
export async function mergePerson(mergedId: string, keepId: string) {
  return powerSync.writeTransaction(async (tx) => {
    const removed = await readPerson(tx, mergedId)
    const kept = await readPerson(tx, keepId)
    if (removed.id === kept.id) {
      throw new IntegrityError('A person cannot be merged into itself.')
    }
    const links = await tx.getAll<PersonLink>(
      'SELECT * FROM transaction_people WHERE person_id = ?',
      [removed.id],
    )
    const keptOn = await tx.getAll<{ transaction_id: string }>(
      'SELECT transaction_id FROM transaction_people WHERE person_id = ?',
      [kept.id],
    )
    const hasKept = new Set(keptOn.map((link) => link.transaction_id))
    const movedLinkIds: string[] = []
    const deletedLinks: PersonLink[] = []
    for (const link of links) {
      if (hasKept.has(link.transaction_id)) {
        await tx.execute('DELETE FROM transaction_people WHERE id = ?', [link.id])
        deletedLinks.push(link)
      } else {
        await tx.execute('UPDATE transaction_people SET person_id = ? WHERE id = ?', [
          kept.id,
          link.id,
        ])
        movedLinkIds.push(link.id)
      }
    }
    await tx.execute('DELETE FROM people WHERE id = ?', [removed.id])
    return { row: removed, movedLinkIds, deletedLinks }
  })
}

export async function deletePerson(id: string) {
  return powerSync.writeTransaction(async (tx) => {
    const row = await readPerson(tx, id)
    const used = await tx.getOptional(
      'SELECT id FROM transaction_people WHERE person_id = ? LIMIT 1',
      [id],
    )
    if (used) {
      throw new IntegrityError(
        `“${row.name}” has transactions. Merge it into another person first.`,
      )
    }
    await tx.execute('DELETE FROM people WHERE id = ?', [id])
    return row
  })
}

/**
 * Refuses when the name is used again. After a merge, `movedLinkIds` go back to the row and
 * `deletedLinks` are inserted again, unless their transaction has been deleted since.
 */
export async function restorePerson(
  row: PersonRow,
  movedLinkIds: string[] = [],
  deletedLinks: PersonLink[] = [],
) {
  await powerSync.writeTransaction(async (tx) => {
    await assertNameFree(tx, row.name, row.id)
    await insertRow(tx, row)
    for (const id of movedLinkIds) {
      await tx.execute('UPDATE transaction_people SET person_id = ? WHERE id = ?', [row.id, id])
    }
    for (const link of deletedLinks) {
      await tx.execute(
        'INSERT INTO transaction_people (id, transaction_id, person_id) SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM transactions WHERE id = ?)',
        [link.id, link.transaction_id, link.person_id, link.transaction_id],
      )
    }
  })
}

async function assertNameFree(tx: WriteTx, name: string, exceptId?: string) {
  await assertUnique(tx, 'people', 'name', name, { exceptId }).catch((error: unknown) => {
    throw error instanceof NameTakenError
      ? new NameTakenError('Another person already has this name.')
      : error
  })
}

function insertRow(tx: WriteTx, row: PersonRow) {
  return tx.execute('INSERT INTO people (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)', [
    row.id,
    row.name,
    row.created_at,
    row.updated_at,
  ])
}
