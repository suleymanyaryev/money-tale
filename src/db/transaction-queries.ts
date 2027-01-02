import { correctionCategory } from '@/shared/category/built-in-categories'
import { sql } from 'kysely'
import { db } from './database'
import { personLinks, tagLinks, type Links } from './links'

/** 1 or 0. A refund has no column of its own (docs/adr/0004-the-amount-is-signed.md). */
export const refundSql = (transaction: string) =>
  `(${transaction}.amount > 0 AND EXISTS (SELECT 1 FROM categories WHERE categories.id = ${transaction}.category_id AND categories.kind = 'expense'))`

export const transactionColumns = [
  'id',
  'date',
  'wallet_id as walletId',
  'amount',
  'rate',
  'rate_typed as rateTyped',
  'category_id as categoryId',
  'item_id as itemId',
  'product_id as productId',
  'note',
  'to_finish as toFinish',
  'created_at as createdAt',
  'event_id as eventId',
  'shop_id as shopId',
  'receipt_id as receiptId',
  'position',
  'price_before_discount as priceBeforeDiscount',
  'quantity',
  'unit_id as unitId',
  'size_quantity as sizeQuantity',
  'size_unit_id as sizeUnitId',
  'period_start as periodStart',
  'period_end as periodEnd',
  'original_amount as originalAmount',
  'original_currency as originalCurrency',
  'transfer_id as transferId',
  sql.raw<number>(refundSql('transactions')).as('refund'),
] as const

/**
 * JSON text, because a live query returns plain rows. Sorted by name, so that the order is always
 * the same: the link tables keep none. SQLite does not know the Turkmen order, so what shows the
 * names sorts them again with `compareNames`.
 */
export const linkedColumn = <Alias extends string>(
  { table, column, parent }: Links,
  of: 'id' | 'name',
  alias: Alias,
) =>
  sql<string>`(SELECT json_group_array(named.${sql.ref(of)} ORDER BY named.name COLLATE NOCASE) FROM ${sql.table(table)} AS link JOIN ${sql.table(parent)} AS named ON named.id = link.${sql.ref(column)} WHERE link.transaction_id = transactions.id)`.as(
    alias,
  )

export const personIdsColumn = linkedColumn(personLinks, 'id', 'personIds')
export const tagIdsColumn = linkedColumn(tagLinks, 'id', 'tagIds')

/** Inside a day the row entered last is first. */
const listedTransactions = () =>
  db
    .selectFrom('transactions')
    .select(transactionColumns)
    .select(personIdsColumn)
    .select(tagIdsColumn)
    .select((eb) => {
      // The list of one wallet does not have the other half of a transfer.
      const otherHalf = eb
        .selectFrom('transactions as other')
        .whereRef('other.transfer_id', '=', 'transactions.transfer_id')
        .whereRef('other.category_id', '=', 'transactions.category_id')
        .whereRef('other.id', '!=', 'transactions.id')
      return [
        otherHalf.select('other.id').as('otherId'),
        otherHalf.select('other.wallet_id').as('otherWalletId'),
        otherHalf.select('other.amount').as('otherAmount'),
      ]
    })
    .orderBy('date', 'desc')
    .orderBy('created_at', 'desc')

export const transactionsOfMonthQuery = (month: string, walletId?: string) => {
  const query = listedTransactions()
    .where('date', '>=', `${month}-01`)
    .where('date', '<=', `${month}-31`)
  return walletId ? query.where('wallet_id', '=', walletId) : query
}

/** The same rows as a month's, for the matches of a search that are drawn. */
export const listedByIdsQuery = (ids: string[]) => listedTransactions().where('id', 'in', ids)

export const transactionsExistQuery = db.selectFrom('transactions').select('id').limit(1)

export const transactionsByIdsQuery = (ids: string[]) =>
  db
    .selectFrom('transactions')
    .select(transactionColumns)
    .select(personIdsColumn)
    .select(tagIdsColumn)
    .where('id', 'in', ids)

/**
 * The transactions that are the newest by `created_at` of their item or product to have the value.
 * A correction is no use of its item: a new line is never proposed its category.
 */
const newestWith = (value: 'category_id' | 'unit_id', of: 'item_id' | 'product_id') =>
  db
    .selectFrom('transactions as t')
    .where(`t.${of}`, 'is not', null)
    .where(`t.${value}`, 'is not', null)
    .where('t.category_id', 'is not', correctionCategory.id)
    .where('t.created_at', '=', (eb) =>
      eb
        .selectFrom('transactions as newer')
        .select((inner) => inner.fn.max('newer.created_at').as('latest'))
        .whereRef(`newer.${of}`, '=', `t.${of}`)
        .where(`newer.${value}`, 'is not', null)
        .where('newer.category_id', 'is not', correctionCategory.id),
    )

export const lastCategoryOfItemsQuery = newestWith('category_id', 'item_id')
  .select(['t.item_id as itemId', 't.category_id as categoryId'])
  .$narrowType<{ itemId: string; categoryId: string }>()

export const lastCategoryOfProductsQuery = newestWith('category_id', 'product_id')
  .select(['t.product_id as productId', 't.category_id as categoryId'])
  .$narrowType<{ productId: string; categoryId: string }>()

export const lastUnitOfItemsQuery = newestWith('unit_id', 'item_id')
  .select(['t.item_id as itemId', 't.unit_id as unitId'])
  .$narrowType<{ itemId: string; unitId: string }>()

/** What was paid for a product, or for an item with no product. Newest first. */
export const purchasesQuery = (itemId: string, productId: string | null) =>
  db
    .selectFrom('transactions as t')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .select([
      't.item_id as itemId',
      't.product_id as productId',
      't.amount',
      'w.currency',
      't.quantity',
      't.unit_id as unitId',
      't.size_quantity as sizeQuantity',
      't.size_unit_id as sizeUnitId',
      't.shop_id as shopId',
      't.date',
      't.created_at as createdAt',
    ])
    .where('t.item_id', '=', itemId)
    .where('t.product_id', 'is', productId)
    .where('t.amount', '<', 0)
    .where('t.quantity', 'is not', null)
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')
    .$narrowType<{ quantity: number }>()
