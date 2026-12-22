import { assertExists } from './integrity'
import type { WriteTx } from './migrations'

export const personLinks = {
  table: 'transaction_people',
  column: 'person_id',
  parent: 'people',
  noun: 'The person',
} as const
export const tagLinks = {
  table: 'transaction_tags',
  column: 'tag_id',
  parent: 'tags',
  noun: 'The tag',
} as const

export type Links = typeof personLinks | typeof tagLinks

export async function assertAllExist(tx: WriteTx, { parent, noun }: Links, ids: string[] = []) {
  for (const id of ids) {
    await assertExists(tx, parent, id, noun)
  }
}
