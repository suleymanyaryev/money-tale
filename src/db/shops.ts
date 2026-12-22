import { db } from './database'
import {
  addNamed,
  deleteNamed,
  inHeaderOf,
  latestTransactions,
  mergeOnColumn,
  restoreOnColumn,
  saveNamed,
  usesOf,
  type ColumnMove,
  type NamedList,
} from './named-lists'
import type { Database } from './schema'

const shops = {
  table: 'shops',
  noun: 'shop',
  use: { table: 'transactions', column: 'shop_id' },
  header: { table: 'receipts', column: 'shop_id', key: 'shopId' },
} as const satisfies NamedList<'shops'>

export const shopsQuery = db.selectFrom('shops').select(['id', 'name'])

export const shopsUsesQuery = db
  .selectFrom('shops')
  .select(['id', 'name', usesOf(shops), inHeaderOf(shops)])

export const latestTransactionsOfShopQuery = (shopId: string) =>
  latestTransactions().where('t.shop_id', '=', shopId)

/** Made only by choosing "Create …" in the suggestions. */
export const addShop = (name: string) => addNamed(shops, name)

export const saveShop = ({ id, name }: { id: string; name: string }) => saveNamed(shops, id, name)

export const mergeShop = (mergedId: string, keepId: string) =>
  mergeOnColumn(shops, mergedId, keepId)

export const deleteShop = (id: string) => deleteNamed(shops, id)

export const restoreShop = (row: Database['shops'], moved?: ColumnMove) =>
  restoreOnColumn(shops, row, moved)
