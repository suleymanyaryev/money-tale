import { sql } from 'kysely'
import { debtCategory, transferCategory } from '@/shared/category/built-in-categories'
import { db } from './database'
import { findQuery, type Filter } from './find'

/**
 * Every transaction of the days from `first` to `last` that a report counts, the newest day first:
 * no half of a transfer and no debt transaction. A correction is among them, and is told by its
 * category. With filters only those that match, as in a search, but no filters is every row.
 */
export const reportRowsQuery = (first: string, last: string, filters: Filter[]) =>
  db
    .selectFrom('transactions as t')
    .leftJoin('categories as c', 'c.id', 't.category_id')
    .leftJoin('categories as parent', 'parent.id', 'c.parent_id')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .leftJoin('items as i', 'i.id', 't.item_id')
    .leftJoin('items as parentItem', 'parentItem.id', 'i.parent_id')
    .leftJoin('shops as s', 's.id', 't.shop_id')
    .select((eb) => [
      't.id',
      't.date',
      't.amount',
      't.rate',
      't.wallet_id as walletId',
      'w.currency',
      't.note',
      't.category_id as categoryId',
      'c.kind',
      'c.name',
      'c.icon',
      eb.fn.coalesce('parent.color', 'c.color').as('color'),
      'parent.id as parentId',
      'parent.name as parentName',
      'parent.icon as parentIcon',
      't.item_id as itemId',
      'i.name as itemName',
      'parentItem.id as parentItemId',
      'parentItem.name as parentItemName',
      't.shop_id as shopId',
      's.name as shopName',
    ])
    .where('t.date', '>=', first)
    .where('t.date', '<=', last)
    .where((eb) =>
      eb.or([
        eb('t.category_id', 'is', null),
        eb('t.category_id', 'not in', [transferCategory.id, debtCategory.id]),
      ]),
    )
    .$if(filters.length > 0, (query) => {
      // The days again, as looking for a text in those of all years takes twice as long.
      const found = findQuery([
        ...filters,
        { field: 'from', value: first },
        { field: 'to', value: last },
      ])
      return query.where('t.id', 'in', found.clearSelect().clearOrderBy().select('id'))
    })
    .orderBy('t.date', 'desc')
    .orderBy('t.created_at', 'desc')

/** The date of the profile's first transaction of any kind, and no row before there is one. */
export const firstTransactionQuery = db
  .selectFrom('transactions')
  .select('date')
  .orderBy('date')
  .limit(1)

/**
 * The balance of every wallet, archived ones too, at the end of each month in which it has a
 * transaction, in the order of the months. A wallet with none has one row without a month.
 */
export const walletBalancesQuery = db
  .selectFrom('wallets as w')
  // Summed before the join, which would go through every transaction once for each wallet.
  .leftJoin(
    (eb) =>
      eb
        .selectFrom('transactions')
        .select([
          'wallet_id',
          sql<string>`substr(date, 1, 7)`.as('month'),
          (sums) => sums.fn.sum<number>('amount').as('amount'),
        ])
        .groupBy(['month', 'wallet_id'])
        .as('t'),
    (join) => join.onRef('t.wallet_id', '=', 'w.id'),
  )
  .select([
    'w.id as walletId',
    'w.currency',
    'w.opening_balance as openingBalance',
    't.month',
    sql<number>`w.opening_balance + COALESCE(SUM(t.amount) OVER (PARTITION BY w.id ORDER BY t.month), 0)`.as(
      'balance',
    ),
  ])
  .orderBy('w.position')
  .orderBy('t.month')
