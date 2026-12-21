import { db } from './database'
import {
  addNamed,
  deleteNamed,
  latestTransactions,
  mergeLinked,
  restoreLinked,
  saveNamed,
  usesOf,
  type LinkRow,
  type NamedList,
} from './named-lists'
import type { Database } from './schema'

const people = {
  table: 'people',
  noun: 'person',
  use: { table: 'transaction_people', column: 'person_id' },
} as const satisfies NamedList<'people'>

export const peopleQuery = db.selectFrom('people').select(['id', 'name'])

export const peopleUsesQuery = db.selectFrom('people').select(['id', 'name', usesOf(people)])

export const latestTransactionsOfPersonQuery = (personId: string) =>
  latestTransactions()
    .innerJoin('transaction_people as link', 'link.transaction_id', 't.id')
    .where('link.person_id', '=', personId)

/** Made only by choosing "Create …" in the suggestions. */
export const addPerson = (name: string) => addNamed(people, name)

export const savePerson = ({ id, name }: { id: string; name: string }) =>
  saveNamed(people, id, name)

export const mergePerson = (mergedId: string, keepId: string) =>
  mergeLinked(people, mergedId, keepId)

export const deletePerson = (id: string) => deleteNamed(people, id)

export const restorePerson = (
  row: Database['people'],
  movedIds?: string[],
  deletedLinks?: LinkRow[],
) => restoreLinked(people, row, movedIds, deletedLinks)
