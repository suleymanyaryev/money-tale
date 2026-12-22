import { db } from './database'
import {
  addNamed,
  deleteNamed,
  inHeaderOf,
  latestTransactions,
  mergeLinked,
  restoreLinked,
  saveNamed,
  usesOf,
  type LinkedMove,
  type NamedList,
} from './named-lists'
import type { Database } from './schema'

const tags = {
  table: 'tags',
  noun: 'tag',
  use: { table: 'transaction_tags', column: 'tag_id' },
  header: { table: 'receipt_tags', column: 'tag_id', key: 'tagIds' },
} as const satisfies NamedList<'tags'>

export const tagsQuery = db.selectFrom('tags').select(['id', 'name'])

export const tagsUsesQuery = db
  .selectFrom('tags')
  .select(['id', 'name', usesOf(tags), inHeaderOf(tags)])

export const latestTransactionsOfTagQuery = (tagId: string) =>
  latestTransactions()
    .innerJoin('transaction_tags as link', 'link.transaction_id', 't.id')
    .where('link.tag_id', '=', tagId)

/** Made only by choosing "Create …" in the suggestions. */
export const addTag = (name: string) => addNamed(tags, name)

export const saveTag = ({ id, name }: { id: string; name: string }) => saveNamed(tags, id, name)

export const mergeTag = (mergedId: string, keepId: string) => mergeLinked(tags, mergedId, keepId)

export const deleteTag = (id: string) => deleteNamed(tags, id)

export const restoreTag = (row: Database['tags'], moved?: LinkedMove) =>
  restoreLinked(tags, row, moved)
