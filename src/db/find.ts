import {
  sql,
  type Expression,
  type ExpressionBuilder,
  type InferResult,
  type SqlBool,
} from 'kysely'
import { currencies } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'
import { db, powerSync } from './database'
import { personLinks, tagLinks } from './links'
import type { Database } from './schema'
import { linkedColumn, refundSql } from './transactions'

/**
 * A name is held by its id, an amount as typed, a date as a day or a month, and a period as
 * `2026-10` or `2026-06..2026-11`. "To finish" has the value 'yes'.
 */
export interface Filter {
  field:
    | 'text'
    | 'category'
    | 'item'
    | 'person'
    | 'tag'
    | 'event'
    | 'shop'
    | 'wallet'
    | 'from'
    | 'to'
    | 'min'
    | 'max'
    | 'period'
    | 'finish'
  value: string
}

type Builder = ExpressionBuilder<Database, 'transactions'>

/** When a transaction matches any of the values of one field. A limit has one value. */
const matchesAny: Record<Filter['field'], (eb: Builder, values: string[]) => Expression<SqlBool>> =
  {
    text: (eb, values) => eb.or(values.map((value) => hasEveryWord(value))),
    category: (eb, ids) => eb('category_id', 'in', withChildren('categories', ids)),
    item: (eb, ids) => eb('item_id', 'in', withChildren('items', ids)),
    person: (eb, ids) =>
      eb(
        'id',
        'in',
        db.selectFrom('transaction_people').select('transaction_id').where('person_id', 'in', ids),
      ),
    tag: (eb, ids) =>
      eb(
        'id',
        'in',
        db.selectFrom('transaction_tags').select('transaction_id').where('tag_id', 'in', ids),
      ),
    event: (eb, ids) => eb('event_id', 'in', ids),
    shop: (eb, ids) => eb('shop_id', 'in', ids),
    wallet: (eb, ids) => eb('wallet_id', 'in', ids),
    finish: (eb) => eb('to_finish', '=', 1),
    // Dates compare as text: a month sorts before its first day, and no day sorts after its 31st.
    from: (eb, [date]) => eb('date', '>=', date!),
    to: (eb, [date]) => eb('date', '<=', date!.length === 7 ? `${date}-31` : date!),
    min: (eb, [amount]) => amountIs(eb, '>=', amount!),
    max: (eb, [amount]) => amountIs(eb, '<=', amount!),
    period: (eb, [period]) => {
      const [first, last = first] = period!.split('..') as [string, string?]
      return eb.and([eb('period_start', '<=', last), eb('period_end', '>=', first)])
    },
  }

/** Without the sign, and read in the currency of the transaction's own wallet. */
const amountIs = (eb: Builder, comparison: '>=' | '<=', typed: string) =>
  eb.or(
    currencies.flatMap(({ code }) => {
      const read = parseAmount(typed, code)
      return read.ok
        ? eb.and([
            eb(
              'wallet_id',
              'in',
              db.selectFrom('wallets').select('id').where('currency', '=', code),
            ),
            eb(eb.fn<number>('abs', ['amount']), comparison, read.minor),
          ])
        : []
    }),
  )

const withChildren = (table: 'categories' | 'items', ids: string[]) =>
  db
    .selectFrom(table)
    .select('id')
    .where((eb) => eb.or([eb('id', 'in', ids), eb('parent_id', 'in', ids)]))

// Line breaks keep a word from being found across the end of one text and the start of the next.
const searchedText = sql<string>`coalesce(transactions.note, '') || char(10) || coalesce((SELECT name FROM items WHERE items.id = transactions.item_id), '') || char(10) || coalesce((SELECT name FROM products WHERE products.id = transactions.product_id), '')`

function hasEveryWord(text: string) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  return sql<SqlBool>`(${sql.join(
    words.map((word) => sql`instr(${lowerFor(word)}, ${word}) > 0`),
    sql` AND `,
  )})`
}

/**
 * SQLite lowers ASCII letters only. A word can be found once the other letters it has are lowered
 * too, so only those are.
 */
function lowerFor(word: string) {
  let lowered = sql<string>`lower(${searchedText})`
  const letters = new Set(word.replaceAll(/[a-z]/g, ''))
  for (const letter of letters) {
    const capital = letter.toUpperCase()
    if (capital !== letter) {
      lowered = sql<string>`replace(${lowered}, ${capital}, ${letter})`
    }
  }
  return lowered
}

/**
 * Every match of all dates, newest day first. Different fields must all match, and any value of
 * one field. No filters is no search, and finds nothing.
 */
export const findQuery = (filters: Filter[]) =>
  db
    .selectFrom('transactions')
    .select([
      'id',
      'date',
      'wallet_id as walletId',
      'amount',
      'rate',
      'category_id as categoryId',
      'transfer_id as transferId',
      sql.raw<number>(refundSql('transactions')).as('refund'),
    ])
    .where((eb) => {
      const fields = [...new Set(filters.map(({ field }) => field))]
      return fields.length === 0
        ? sql<SqlBool>`false`
        : eb.and(
            fields.map((field) =>
              matchesAny[field](
                eb,
                filters.filter((filter) => filter.field === field).map(({ value }) => value),
              ),
            ),
          )
    })
    .orderBy('date', 'desc')
    .orderBy('created_at')

/** One row for each match, with names in place of ids, in the order of the list. */
const csvRowsQuery = (filters: Filter[]) =>
  db
    .selectFrom('transactions')
    .innerJoin('wallets as wallet', 'wallet.id', 'transactions.wallet_id')
    .leftJoin('categories as category', 'category.id', 'transactions.category_id')
    .leftJoin('categories as parent', 'parent.id', 'category.parent_id')
    .leftJoin('items as item', 'item.id', 'transactions.item_id')
    .leftJoin('products as product', 'product.id', 'transactions.product_id')
    .leftJoin('units as unit', 'unit.id', 'transactions.unit_id')
    .leftJoin('units as size_unit', 'size_unit.id', 'transactions.size_unit_id')
    .leftJoin('events as event', 'event.id', 'transactions.event_id')
    .leftJoin('shops as shop', 'shop.id', 'transactions.shop_id')
    .select([
      'transactions.date',
      'wallet.name as wallet',
      'transactions.amount',
      'wallet.currency',
      'category.name as category',
      'parent.name as parentCategory',
      'item.name as item',
      'product.name as product',
      'transactions.quantity',
      'unit.name as unit',
      'transactions.size_quantity as size',
      'size_unit.name as sizeUnit',
      'event.name as event',
      'shop.name as shop',
      'transactions.note',
      'transactions.to_finish as toFinish',
      'transactions.period_start as periodStart',
      'transactions.period_end as periodEnd',
      'transactions.original_amount as originalAmount',
      'transactions.original_currency as originalCurrency',
      'transactions.rate',
      'transactions.receipt_id as receiptId',
      'transactions.transfer_id as transferId',
    ])
    .select(linkedColumn(personLinks, 'name', 'people'))
    .select(linkedColumn(tagLinks, 'name', 'tags'))
    // The filters name their columns without a table, so they stay in a query of their own.
    .where('transactions.id', 'in', findQuery(filters).clearSelect().clearOrderBy().select('id'))
    .orderBy('transactions.date', 'desc')
    .orderBy('transactions.created_at')

export function readCsvRows(filters: Filter[]) {
  const query = csvRowsQuery(filters)
  const { sql: text, parameters } = query.compile()
  return powerSync.getAll<InferResult<typeof query>[number]>(text, [...parameters])
}
