import { sql } from 'kysely'
import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import {
  insertLink,
  insertRow,
  newRow,
  readCategory,
  readWallet,
  removeTransaction,
} from './transactions'
import { personLinks } from './links'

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

export interface ForgiveDraft {
  personId: string
  /** The currency of the debt, which the wallet has too. */
  currency: CurrencyCode
  walletId: string
  categoryId: string
  date: string
  note: string
}

/**
 * Closes the debt and counts the same amount as an expense, or as an income when the user is the
 * one forgiven. The two cancel in the wallet, whose balance stays.
 */
export const forgive = ({ personId, currency, walletId, categoryId, date, note }: ForgiveDraft) =>
  powerSync.writeTransaction(async (tx) => {
    const { sql: text, parameters } = debtBalancesQuery
      .where('p.id', '=', personId)
      .where(countedCurrency, '=', currency)
      .compile()
    const found = await tx.getOptional<{ debt: number }>(text, [...parameters])
    if (!found) {
      throw new IntegrityError(`Nothing is owed in ${currency} any more.`)
    }
    const wallet = await readWallet(tx, walletId)
    if (wallet.currency !== currency) {
      throw new IntegrityError(`A debt in ${currency} is forgiven through a wallet in ${currency}.`)
    }
    const category = await readCategory(tx, categoryId)
    if (category.kind !== (found.debt > 0 ? 'expense' : 'income')) {
      throw new IntegrityError(
        found.debt > 0
          ? 'Forgiving what a person owes you needs an expense category.'
          : 'A debt that you are forgiven needs an income category.',
      )
    }

    const now = Date.now()
    const shared = { transferId: null, date, wallet, note }
    const debt = await newRow(tx, {
      ...shared,
      amount: found.debt,
      categoryId: debtCategory.id,
      at: new Date(now).toISOString(),
    })
    const counted = await newRow(tx, {
      ...shared,
      amount: -found.debt,
      categoryId,
      // Inside a day only the time orders the rows, so the two do not share one.
      at: new Date(now + 1).toISOString(),
    })
    for (const row of [debt, counted]) {
      await insertRow(tx, row)
      await insertLink(tx, personLinks, {
        id: crypto.randomUUID(),
        transaction_id: row.id,
        person_id: personId,
      })
    }
    return { debt, counted }
  })

export const undoForgive = ({ debt, counted }: Awaited<ReturnType<typeof forgive>>) =>
  powerSync.writeTransaction(async (tx) => {
    await removeTransaction(tx, debt.id)
    await removeTransaction(tx, counted.id)
  })
