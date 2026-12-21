import { db } from './database'
import {
  addNamed,
  deleteNamed,
  latestTransactions,
  mergeOnTransactions,
  restoreOnTransactions,
  saveNamed,
  usesOf,
  type NamedList,
} from './named-lists'
import type { Database } from './schema'

const shops = {
  table: 'shops',
  noun: 'shop',
  use: { table: 'transactions', column: 'shop_id' },
} as const satisfies NamedList<'shops'>

export const shopsQuery = db.selectFrom('shops').select(['id', 'name'])

export const shopsUsesQuery = db.selectFrom('shops').select(['id', 'name', usesOf(shops)])

export const latestTransactionsOfShopQuery = (shopId: string) =>
  latestTransactions().where('t.shop_id', '=', shopId)

/** Made only by choosing "Create …" in the suggestions. */
export const addShop = (name: string) => addNamed(shops, name)

export const saveShop = ({ id, name }: { id: string; name: string }) => saveNamed(shops, id, name)

export const mergeShop = (mergedId: string, keepId: string) =>
  mergeOnTransactions(shops, mergedId, keepId)

export const deleteShop = (id: string) => deleteNamed(shops, id)

export const restoreShop = (row: Database['shops'], movedIds?: string[]) =>
  restoreOnTransactions(shops, row, movedIds)
