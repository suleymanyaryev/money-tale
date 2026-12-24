import type { NewName } from '@/shared/names/new-name'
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
  tagIds: string[]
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
  const rows = await tx.getAll<{ id: string; name: string }>(`SELECT id, name FROM ${tables[list]}`)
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
export async function makeNewNames<T extends Draft>(tx: WriteTx, draft: T): Promise<T> {
  const { newNames = [] } = draft
  const made = new Map<string, string>()
  for (const name of newNames) {
    made.set(name.id, await idOf(tx, name))
  }
  const real = (id: string) => made.get(id) ?? id
  return {
    ...draft,
    ...(draft.itemId && { itemId: real(draft.itemId) }),
    ...(draft.eventId && { eventId: real(draft.eventId) }),
    ...(draft.shopId && { shopId: real(draft.shopId) }),
    ...(draft.personIds && { personIds: draft.personIds.map((id) => real(id)) }),
    tagIds: draft.tagIds.map((id) => real(id)),
  }
}
