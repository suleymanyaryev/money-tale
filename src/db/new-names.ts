import type { NewName } from '@/shared/names/new-name'
import type { Named } from '@/shared/names/named'
import { powerSync } from './database'
import { insertItem } from './items'
import type { WriteTx } from './migrations'
import { insertNamed } from './named-lists'

export interface WithNewNames {
  newNames?: NewName[]
}

interface Draft extends WithNewNames {
  itemId?: string | null
  eventId?: string | null
  shopId?: string | null
  personIds?: string[]
  tagIds?: string[]
  addPersonId?: string
  addTagId?: string
}

const tables = {
  item: 'items',
  person: 'people',
  tag: 'tags',
  event: 'events',
  shop: 'shops',
} as const

/** Looked up first, as an earlier line of the same entering may have made it. */
async function idOf(tx: WriteTx, { list, name }: NewName) {
  const rows = await tx.getAll<Named>(`SELECT id, name FROM ${tables[list]}`)
  const found = rows.find((row) => row.name.toLowerCase() === name.toLowerCase())
  if (found) {
    return found.id
  }
  const made =
    list === 'item'
      ? await insertItem(tx, name)
      : await insertNamed(tx, { table: tables[list], noun: list }, name)
  return made.id
}

/** Makes them inside the write of the draft, and puts their ids where their stand-ins are. */
export async function makeNewNames<T extends Draft>(
  tx: WriteTx,
  draft: T,
): Promise<Omit<T, 'newNames'>> {
  const { newNames = [], ...rest } = draft
  const made = new Map<string, string>()
  for (const name of newNames) {
    made.set(name.id, await idOf(tx, name))
  }
  const real = (id: string) => made.get(id) ?? id
  return {
    ...rest,
    ...(draft.itemId && { itemId: real(draft.itemId) }),
    ...(draft.eventId && { eventId: real(draft.eventId) }),
    ...(draft.shopId && { shopId: real(draft.shopId) }),
    ...(draft.personIds && { personIds: draft.personIds.map((id) => real(id)) }),
    ...(draft.tagIds && { tagIds: draft.tagIds.map((id) => real(id)) }),
    ...(draft.addPersonId && { addPersonId: real(draft.addPersonId) }),
    ...(draft.addTagId && { addTagId: real(draft.addTagId) }),
  }
}

/**
 * Those that a write has just made, or else made now. For a screen that holds on to what it wrote,
 * or that keeps a name before there is a row to write it with.
 */
export const resolveNewNames = async <T extends Draft>(draft: T): Promise<Omit<T, 'newNames'>> =>
  draft.newNames ? powerSync.writeTransaction((tx) => makeNewNames(tx, draft)) : draft
