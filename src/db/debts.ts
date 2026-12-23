import { sql } from 'kysely'
import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { db } from './database'

/** The original amount in its currency when the transaction has one, else what the wallet lost or got. */
const countedAmount = sql<number>`coalesce(t.original_amount, t.amount)`
const countedCurrency = sql<CurrencyCode>`coalesce(t.original_currency, w.currency)`

/** Above zero the person owes the user, below zero the user owes the person. */
const debtSql = sql<number>`-sum(${countedAmount})`

/** One row per person per currency. A debt is worked out here, never stored. */
export const debtBalancesQuery = db
  .selectFrom('transactions as t')
  .innerJoin('transaction_people as link', 'link.transaction_id', 't.id')
  .innerJoin('people as p', 'p.id', 'link.person_id')
  .innerJoin('wallets as w', 'w.id', 't.wallet_id')
  .select(['p.id as personId', 'p.name', countedCurrency.as('currency'), debtSql.as('debt')])
  .where('t.category_id', '=', debtCategory.id)
  .groupBy(['p.id', 'p.name', countedCurrency])
  .having(debtSql, '!=', 0)
  .orderBy('currency')

/** In date and entering order, which the running balance needs. */
export const debtTransactionsQuery = (personId: string) =>
  db
    .selectFrom('transactions as t')
    .innerJoin('transaction_people as link', 'link.transaction_id', 't.id')
    .innerJoin('wallets as w', 'w.id', 't.wallet_id')
    .select([
      't.id',
      't.date',
      't.created_at as createdAt',
      countedAmount.as('amount'),
      countedCurrency.as('currency'),
      'w.name as wallet',
      't.note',
    ])
    .where('t.category_id', '=', debtCategory.id)
    .where('link.person_id', '=', personId)
    .orderBy('t.date')
    .orderBy('t.created_at')
