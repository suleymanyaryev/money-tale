import { sql } from 'kysely'
import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { db } from './database'

/** Above zero the person owes the user, below zero the user owes the person. */
const debtSql = sql<number>`-sum(coalesce(t.original_amount, t.amount))`

/** One row per person per currency. A debt is worked out here, never stored. */
export const debtBalancesQuery = db
  .selectFrom('transactions as t')
  .innerJoin('transaction_people as link', 'link.transaction_id', 't.id')
  .innerJoin('people as p', 'p.id', 'link.person_id')
  .innerJoin('wallets as w', 'w.id', 't.wallet_id')
  .select([
    'p.id as personId',
    'p.name',
    sql<CurrencyCode>`coalesce(t.original_currency, w.currency)`.as('currency'),
    debtSql.as('debt'),
  ])
  .where('t.category_id', '=', debtCategory.id)
  .groupBy(['p.id', 'p.name', sql`coalesce(t.original_currency, w.currency)`])
  .having(debtSql, '!=', 0)
  .orderBy('currency')
