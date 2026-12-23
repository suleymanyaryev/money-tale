import {
  correctionCategory,
  debtCategory,
  transferCategory,
} from '@/shared/category/built-in-categories'
import { sql } from 'kysely'
import { periodProblem } from '@/shared/date/period'
import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import { mainRateReason } from '@/shared/money/rate'
import { readMainCurrency } from './data-settings'
import { db, powerSync } from './database'
import { assertExists } from './integrity'
import { assertAllExist, personLinks, tagLinks, type Links } from './links'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { WriteTx } from './migrations'
import type { LinkRow } from './named-lists'
import { readProduct, takeUsualUnit } from './products'
import { removeIfEmpty, reopenPlace, type Place, type RemovedReceipt } from './receipt-rows'
import type { Database } from './schema'
import { assertSize, assertUnitsExist } from './units'

/** 1 or 0. A refund has no column of its own (docs/adr/0004-the-amount-is-signed.md). */
export const refundSql = (transaction: string) =>
  `(${transaction}.amount > 0 AND EXISTS (SELECT 1 FROM categories WHERE categories.id = ${transaction}.category_id AND categories.kind = 'expense'))`

export const transactionColumns = [
  'id',
  'date',
  'wallet_id as walletId',
  'amount',
  'rate',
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
 * JSON text, because a live query returns plain rows. Sorted by name: the link tables keep no
 * order, so this is the only order every screen can agree on.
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

/** Inside a day the rows keep the order they were entered in. */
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
    .orderBy('created_at')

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

export interface TransactionDraft {
  date: string
  walletId: string
  /** Whole minor units, unsigned. Adding gives it the sign of the category, a refund or the direction. */
  amount: number
  /** Only of a debt transaction, which needs it: Debt is neither an expense nor an income category. */
  direction?: MoneyDirection
  categoryId: string | null
  /** A product brings its own item, whatever is given here. */
  itemId: string | null
  productId?: string | null
  /** A repeated id is stored once. */
  personIds: string[]
  eventId: string | null
  shopId: string | null
  /** A repeated id is stored once. */
  tagIds: string[]
  note: string
  toFinish: boolean
  /** Unsigned like the amount, and more than it. */
  priceBeforeDiscount?: number | null
  /** Unsigned minor units of `originalCurrency`, which is not the wallet's. */
  originalAmount?: number | null
  originalCurrency?: CurrencyCode | null
  /** Money back, which needs an expense category. */
  refund?: boolean
  /** Main currency per one unit of the wallet's. Without one the row takes the rate of the list. */
  rate?: number | null
  /** Whole thousandths of the unit. */
  quantity?: number | null
  unitId?: string | null
  /** Nobody typed the unit, so a product does not take it as its usual one. */
  unitFilled?: boolean
  /** What is inside one counted unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity?: number | null
  sizeUnitId?: string | null
  /** Months as `2026-10`. Both or neither, and equal for one month. */
  periodStart?: string | null
  periodEnd?: string | null
}

export const addTransaction = (draft: TransactionDraft) =>
  powerSync.writeTransaction((tx) => insertTransaction(tx, draft))

/** Adds inside a write that does more. `place` is the line's place in its receipt. */
export async function insertTransaction(tx: WriteTx, draft: TransactionDraft, place?: Place) {
  if (!draft.date) {
    throw new IntegrityError('A transaction needs a date')
  }
  if (!draft.walletId) {
    throw new IntegrityError('A transaction needs a wallet')
  }
  if (!draft.amount) {
    throw new IntegrityError('A transaction needs an amount')
  }
  assertHeldByCategory(draft.categoryId, draft, place)
  const beforeDiscount = draft.priceBeforeDiscount ?? null
  assertAboveAmount(beforeDiscount, draft.amount)

  const wallet = await readWallet(tx, draft.walletId)
  const original = changedOriginal(
    { original_amount: null, original_currency: null },
    draft,
    wallet.currency,
  )
  assertNotCorrection(draft.categoryId)
  const category = draft.categoryId ? await readCategory(tx, draft.categoryId) : undefined
  const sign = signOf(category, draft)
  const product = draft.productId ? await readProduct(tx, draft.productId) : undefined
  const itemId = product?.item_id ?? draft.itemId
  if (itemId) {
    await assertExists(tx, 'items', itemId, 'The item')
  }
  const personIds = [...new Set(draft.personIds)]
  await assertAllExist(tx, personLinks, personIds)
  if (draft.eventId) {
    await assertExists(tx, 'events', draft.eventId, 'The event')
  }
  if (draft.shopId) {
    await assertExists(tx, 'shops', draft.shopId, 'The shop')
  }
  const tagIds = [...new Set(draft.tagIds)]
  await assertAllExist(tx, tagLinks, tagIds)

  const quantity = await changedQuantity(
    tx,
    { quantity: null, unit_id: null, size_quantity: null, size_unit_id: null },
    draft,
  )
  const period = changedPeriod({ period_start: null, period_end: null }, draft)

  const rate = await givenRateOrListed(tx, draft.rate, wallet.currency, draft.date)
  const now = new Date().toISOString()
  const row: Database['transactions'] = {
    id: crypto.randomUUID(),
    date: draft.date,
    wallet_id: draft.walletId,
    amount: sign * draft.amount,
    rate,
    category_id: draft.categoryId,
    item_id: itemId,
    product_id: product?.id ?? null,
    note: draft.note,
    to_finish: draft.toFinish || !draft.categoryId ? 1 : 0,
    created_at: now,
    updated_at: now,
    event_id: draft.eventId,
    shop_id: draft.shopId,
    receipt_id: place?.receiptId ?? null,
    position: place?.position ?? null,
    price_before_discount: beforeDiscount && sign * beforeDiscount,
    ...quantity,
    ...period,
    original_amount: original.amount && sign * original.amount,
    original_currency: original.currency,
    transfer_id: null,
  }
  await insertRow(tx, row)
  if (!draft.unitFilled) {
    await takeUsualUnit(tx, row)
  }
  for (const [links, ids] of [
    [personLinks, personIds],
    [tagLinks, tagIds],
  ] as const) {
    for (const id of ids) {
      await insertLink(tx, links, {
        id: crypto.randomUUID(),
        transaction_id: row.id,
        [links.column]: id,
      })
    }
  }
  return row
}

/**
 * A change keeps the rules of adding, but a wallet or category the row already has may be archived.
 * People and tags are the whole new set: only the links that left or came are written.
 */
export const changeTransaction = (id: string, changes: Partial<TransactionDraft>) =>
  powerSync.writeTransaction(async (tx) => {
    const old = await readTransaction(tx, id)
    if (old.transfer_id) {
      throw new IntegrityError(
        'A transfer has only a date, wallets, amounts, tags, a note and a fee. They are changed on the whole transfer.',
      )
    }
    assertAsReceiptSets(old, changes)
    return updateTransaction(tx, id, changes)
  })

/** Changes inside a write that does more. Only the receipt may give its line another date or shop. */
export async function updateTransaction(
  tx: WriteTx,
  id: string,
  changes: Partial<TransactionDraft>,
) {
  const row = await changedTransaction(tx, await readTransaction(tx, id), changes)
  await writeRow(tx, row)
  if (changes.productId !== undefined || changes.unitId !== undefined) {
    await takeUsualUnit(tx, row)
  }
  await setGivenLinks(tx, id, changes)
  return row
}

export async function setGivenLinks(
  tx: WriteTx,
  id: string,
  { personIds, tagIds }: Partial<TransactionDraft>,
) {
  if (personIds) {
    await setLinks(tx, personLinks, id, personIds)
  }
  if (tagIds) {
    await setLinks(tx, tagLinks, id, tagIds)
  }
}

/** The row after a change, checked by every rule but not written. */
export async function changedTransaction(
  tx: WriteTx,
  old: Database['transactions'],
  changes: Partial<TransactionDraft>,
): Promise<Database['transactions']> {
  assertNotEmptied(changes)
  const walletId = changes.walletId ?? old.wallet_id
  const wallet = await readWallet(tx, walletId, walletId !== old.wallet_id)
  const categoryId = changes.categoryId === undefined ? old.category_id : changes.categoryId
  const category = await changedCategory(tx, old, categoryId)
  assertHeldByCategory(categoryId, changes)
  const signOfCategory = signOf(category, {
    refund: changes.refund ?? (await isRefund(tx, old)),
    direction: changes.direction ?? debtDirection(old),
  })
  // Also when it leaves Correction, so that the wallet's balance does not move.
  const sign = old.category_id === correctionCategory.id ? Math.sign(old.amount) : signOfCategory
  const { itemId, productId } = await changedItem(tx, old, changes)
  if (itemId && itemId !== old.item_id) {
    await assertExists(tx, 'items', itemId, 'The item')
  }

  // Clearing the category sets "to finish". It then clears only with a category.
  const toFinish = changes.toFinish ?? (!categoryId || Boolean(old.to_finish))
  if (!toFinish && !categoryId) {
    throw new IntegrityError('“To finish” can be cleared only with a category.')
  }

  const eventId = await changedId(tx, 'events', 'The event', old.event_id, changes.eventId)
  const shopId = await changedId(tx, 'shops', 'The shop', old.shop_id, changes.shopId)
  await assertAllExist(tx, personLinks, changes.personIds)
  await assertAllExist(tx, tagLinks, changes.tagIds)

  const quantity = await changedQuantity(tx, old, changes)
  const period = changedPeriod(old, changes)

  const amount = changes.amount ?? Math.abs(old.amount)
  const beforeDiscount =
    changes.priceBeforeDiscount === undefined
      ? old.price_before_discount && Math.abs(old.price_before_discount)
      : changes.priceBeforeDiscount
  assertAboveAmount(beforeDiscount, amount)
  const original = changedOriginal(old, changes, wallet.currency)

  const date = changes.date ?? old.date
  return {
    ...old,
    date,
    wallet_id: walletId,
    amount: sign * amount,
    rate: await changedRate(tx, old, changes.rate, wallet.currency, date),
    category_id: categoryId,
    item_id: itemId,
    product_id: productId,
    note: changes.note ?? old.note,
    to_finish: toFinish ? 1 : 0,
    updated_at: new Date().toISOString(),
    event_id: eventId,
    shop_id: shopId,
    price_before_discount: beforeDiscount && sign * beforeDiscount,
    ...quantity,
    ...period,
    original_amount: original.amount && sign * original.amount,
    original_currency: original.currency,
  }
}

export async function writeRow(tx: WriteTx, row: Database['transactions']) {
  await tx.execute(
    'UPDATE transactions SET date = ?, wallet_id = ?, amount = ?, rate = ?, category_id = ?, item_id = ?, product_id = ?, note = ?, to_finish = ?, updated_at = ?, event_id = ?, shop_id = ?, price_before_discount = ?, quantity = ?, unit_id = ?, size_quantity = ?, size_unit_id = ?, period_start = ?, period_end = ?, original_amount = ?, original_currency = ? WHERE id = ?',
    [
      row.date,
      row.wallet_id,
      row.amount,
      row.rate,
      row.category_id,
      row.item_id,
      row.product_id,
      row.note,
      row.to_finish,
      row.updated_at,
      row.event_id,
      row.shop_id,
      row.price_before_discount,
      row.quantity,
      row.unit_id,
      row.size_quantity,
      row.size_unit_id,
      row.period_start,
      row.period_end,
      row.original_amount,
      row.original_currency,
      row.id,
    ],
  )
}

async function changedCategory(tx: WriteTx, old: Database['transactions'], id: string | null) {
  if (id === old.category_id) {
    return id ? readCategory(tx, id, false) : undefined
  }
  assertDebtStays(old.category_id, id)
  assertNotCorrection(id)
  const category = id ? await readCategory(tx, id) : undefined
  if (old.category_id === correctionCategory.id) {
    if (!category) {
      throw new IntegrityError('A correction needs an expense or income category.')
    }
    if (old.amount < 0 && category.kind === 'income') {
      throw new IntegrityError('This correction is money out, so it needs an expense category.')
    }
  }
  return category
}

/** A product brings its item, and goes when the item changes to one it is not of. */
async function changedItem(
  tx: WriteTx,
  old: Database['transactions'],
  { itemId = old.item_id, productId }: Partial<TransactionDraft>,
) {
  const kept = itemId === old.item_id ? old.product_id : null
  const nextId = productId === undefined ? kept : productId
  if (nextId && nextId !== old.product_id) {
    const product = await readProduct(tx, nextId)
    return { itemId: product.item_id, productId: nextId }
  }
  return { itemId: nextId ? old.item_id : itemId, productId: nextId }
}

function assertNotEmptied(changes: Partial<TransactionDraft>) {
  if (changes.date === '') {
    throw new IntegrityError('A transaction needs a date')
  }
  if (changes.walletId === '') {
    throw new IntegrityError('A transaction needs a wallet')
  }
  if (changes.amount === 0) {
    throw new IntegrityError('A transaction needs an amount')
  }
}

export async function readTransaction(tx: WriteTx, id: string) {
  await assertExists(tx, 'transactions', id, 'The transaction')
  return (await tx.getOptional<Database['transactions']>(
    'SELECT * FROM transactions WHERE id = ?',
    [id],
  ))!
}

export const debtOnReceipt = 'A receipt holds only what was bought, not a debt transaction.'

const neverOnDebt = [
  ['itemId', 'item'],
  ['productId', 'product'],
  ['quantity', 'quantity'],
  ['unitId', 'unit'],
  ['sizeQuantity', 'size'],
  ['sizeUnitId', 'size'],
  ['eventId', 'event'],
  ['shopId', 'shop'],
  ['priceBeforeDiscount', 'price before discount'],
  ['periodStart', 'period'],
  ['periodEnd', 'period'],
  ['refund', 'refund mark'],
  ['toFinish', '“to finish” mark'],
  ['rate', 'rate of its own'],
] as const

/** For a whole draft or only a change, as the stored row keeps these rules already. */
function assertHeldByCategory(
  categoryId: string | null,
  draft: Partial<TransactionDraft>,
  place?: Place,
) {
  if (categoryId !== debtCategory.id) {
    return
  }
  if (place) {
    throw new IntegrityError(debtOnReceipt)
  }
  const found = neverOnDebt.find(([field]) => draft[field])
  if (found) {
    throw new IntegrityError(`A debt transaction has no ${found[1]}.`)
  }
  if (draft.personIds && new Set(draft.personIds).size !== 1) {
    throw new IntegrityError('A debt transaction has exactly one person.')
  }
}

/** For a category that changes. */
function assertDebtStays(oldId: string | null, categoryId: string | null) {
  if (oldId === debtCategory.id) {
    throw new IntegrityError('A debt transaction stays in Debt. Delete it and type a new line.')
  }
  if (categoryId === debtCategory.id) {
    throw new IntegrityError(
      'Debt is only for money that you and a person owe each other. Type it in the quick line, such as /debt @ali -500.',
    )
  }
}

/** Missing for any other row, whose category gives its sign. */
function debtDirection({ category_id, amount }: Database['transactions']) {
  if (category_id !== debtCategory.id) {
    return
  }
  return amount > 0 ? 'in' : 'out'
}

function assertAboveAmount(priceBeforeDiscount: number | null, amount: number) {
  if (priceBeforeDiscount !== null && priceBeforeDiscount <= amount) {
    throw new IntegrityError('The price before discount must be more than the amount.')
  }
}

/** What the two hold after a change, the amount unsigned. Checked together because each needs the other. */
function changedOriginal(
  old: Pick<Database['transactions'], 'original_amount' | 'original_currency'>,
  {
    originalAmount: amount = old.original_amount && Math.abs(old.original_amount),
    originalCurrency: currency = old.original_currency,
  }: Partial<TransactionDraft>,
  walletCurrency: CurrencyCode,
) {
  if ((amount === null) !== (currency === null)) {
    throw new IntegrityError('An original amount needs both its number and its currency.')
  }
  if (amount !== null && amount <= 0) {
    throw new IntegrityError('An original amount is more than zero.')
  }
  if (currency && currencies.every(({ code }) => code !== currency)) {
    throw new IntegrityError(`No currency “${currency}”.`)
  }
  if (currency === walletCurrency) {
    throw new IntegrityError(
      `The original amount cannot be in ${currency}, the currency of the wallet.`,
    )
  }
  return { amount, currency }
}

/** The lines of a receipt share its date and shop. The values a line has already may be sent again. */
export function assertAsReceiptSets(
  old: Database['transactions'],
  { date = old.date, shopId = old.shop_id }: Partial<TransactionDraft>,
) {
  if (!old.receipt_id) {
    return
  }
  if (date !== old.date) {
    throw new IntegrityError('The receipt sets the date. Change it in the receipt’s header.')
  }
  if (shopId !== old.shop_id) {
    throw new IntegrityError('The receipt sets the shop. Change it in the receipt’s header.')
  }
}

/** The id after a change, which must exist unless it is the one the row already has. */
async function changedId(
  tx: WriteTx,
  table: 'events' | 'shops',
  noun: string,
  old: string | null,
  id: string | null = old,
) {
  if (id && id !== old) {
    await assertExists(tx, table, id, noun)
  }
  return id
}

type QuantityColumns = Pick<
  Database['transactions'],
  'quantity' | 'unit_id' | 'size_quantity' | 'size_unit_id'
>

/** What the four hold after a change, checked together because each needs the others. */
async function changedQuantity(
  tx: WriteTx,
  old: QuantityColumns,
  {
    quantity = old.quantity,
    unitId = old.unit_id,
    sizeQuantity = old.size_quantity,
    sizeUnitId = old.size_unit_id,
  }: Partial<TransactionDraft>,
): Promise<QuantityColumns> {
  if (quantity !== null && quantity <= 0) {
    throw new IntegrityError('A quantity is more than zero.')
  }
  if (unitId && quantity === null) {
    throw new IntegrityError('A unit needs a quantity.')
  }
  assertSize({ unitId, sizeQuantity, sizeUnitId })
  await assertUnitsExist(tx, { unitId, sizeUnitId }, [old.unit_id, old.size_unit_id])
  return {
    quantity,
    unit_id: unitId,
    size_quantity: sizeQuantity,
    size_unit_id: sizeUnitId,
  }
}

/** The two months after a change, checked together because each needs the other. */
function changedPeriod(
  old: Pick<Database['transactions'], 'period_start' | 'period_end'>,
  { periodStart = old.period_start, periodEnd = old.period_end }: Partial<TransactionDraft>,
) {
  const problem =
    periodStart === null && periodEnd === null ? undefined : periodProblem(periodStart, periodEnd)
  if (problem) {
    throw new IntegrityError(problem)
  }
  return { period_start: periodStart, period_end: periodEnd }
}

/** A link that stays keeps its row, so a sync sees nothing change for it. */
export async function setLinks(
  tx: WriteTx,
  { table, column }: Links,
  transactionId: string,
  ids: string[],
) {
  const wanted = new Set(ids)
  const old = await tx.getAll<{ id: string; other: string }>(
    `SELECT id, ${column} AS other FROM ${table} WHERE transaction_id = ?`,
    [transactionId],
  )
  const had = new Set(old.map(({ other }) => other))
  const left = old.filter(({ other }) => !wanted.has(other))
  for (const link of left) {
    await tx.execute(`DELETE FROM ${table} WHERE id = ?`, [link.id])
  }
  for (const other of wanted) {
    if (!had.has(other)) {
      await tx.execute(`INSERT INTO ${table} (id, transaction_id, ${column}) VALUES (?, ?, ?)`, [
        crypto.randomUUID(),
        transactionId,
        other,
      ])
    }
  }
}

/** What `deleteTransaction` removed, which `restoreTransaction` puts back. */
export interface DeletedTransaction {
  row: Database['transactions']
  personLinks: Database['transaction_people'][]
  tagLinks: Database['transaction_tags'][]
  /** Set when the row was the last line of its receipt. */
  receipt: RemovedReceipt | undefined
}

export const deleteTransaction = (id: string) =>
  powerSync.writeTransaction((tx) => removeTransaction(tx, id))

export const undoAdd = (added: Database['transactions']) =>
  powerSync.writeTransaction((tx) => removeUnchanged(tx, added))

export async function removeUnchanged(tx: WriteTx, added: Database['transactions']) {
  const now = await readTransaction(tx, added.id)
  for (const column of Object.keys(added) as (keyof typeof added)[]) {
    if (now[column] !== added[column]) {
      throw new IntegrityError('The transaction has changed since.')
    }
  }
  await removeTransaction(tx, added.id)
}

/** Deletes inside a write that does more. */
export async function removeTransaction(tx: WriteTx, id: string): Promise<DeletedTransaction> {
  const row = await readTransaction(tx, id)
  if (row.transfer_id) {
    throw new IntegrityError('A part of a transfer cannot be deleted alone.')
  }
  const deleted = {
    row,
    personLinks: await tx.getAll<Database['transaction_people']>(
      'SELECT * FROM transaction_people WHERE transaction_id = ?',
      [id],
    ),
    tagLinks: await tx.getAll<Database['transaction_tags']>(
      'SELECT * FROM transaction_tags WHERE transaction_id = ?',
      [id],
    ),
  }
  await tx.execute('DELETE FROM transaction_people WHERE transaction_id = ?', [id])
  await tx.execute('DELETE FROM transaction_tags WHERE transaction_id = ?', [id])
  await tx.execute('DELETE FROM transactions WHERE id = ?', [id])
  return {
    ...deleted,
    receipt: row.receipt_id ? await removeIfEmpty(tx, row.receipt_id) : undefined,
  }
}

/**
 * Puts the row and its links back as they were, unless something they point at has gone or been
 * archived since. Returns whether its receipt is open now, or nothing for a line in no receipt.
 */
export const restoreTransaction = (deleted: DeletedTransaction) =>
  powerSync.writeTransaction((tx) => putTransactionBack(tx, deleted))

/** Restores inside a write that does more. */
export async function putTransactionBack(tx: WriteTx, deleted: DeletedTransaction) {
  await readWallet(tx, deleted.row.wallet_id)
  if (deleted.row.category_id) {
    await readCategory(tx, deleted.row.category_id)
  }
  const row = await withNamesThatExist(tx, deleted.row)
  await assertAllExist(
    tx,
    personLinks,
    deleted.personLinks.map((link) => link.person_id),
  )
  await assertUnitsExist(tx, { unitId: row.unit_id, sizeUnitId: row.size_unit_id })
  await assertAllExist(
    tx,
    tagLinks,
    deleted.tagLinks.map((link) => link.tag_id),
  )
  const place = row.receipt_id && { receiptId: row.receipt_id, position: row.position! }
  const isOpen = place ? await reopenPlace(tx, place, row, deleted.receipt) : undefined
  await insertRow(tx, row)
  for (const link of deleted.personLinks) {
    await insertLink(tx, personLinks, link)
  }
  for (const link of deleted.tagLinks) {
    await insertLink(tx, tagLinks, link)
  }
  return isOpen
}

/** For an undo, which leaves its own rule for the wallet and the category to the caller. */
export async function withNamesThatExist(tx: WriteTx, stored: Database['transactions']) {
  const product = stored.product_id ? await readProduct(tx, stored.product_id) : undefined
  // The product may be under another item since.
  const row = { ...stored, item_id: product?.item_id ?? stored.item_id }
  if (row.item_id) {
    await assertExists(tx, 'items', row.item_id, 'The item')
  }
  if (row.event_id) {
    await assertExists(tx, 'events', row.event_id, 'The event')
  }
  if (row.shop_id) {
    await assertExists(tx, 'shops', row.shop_id, 'The shop')
  }
  return row
}

export async function readWallet(tx: WriteTx, id: string, mustBeActive = true) {
  await assertExists(tx, 'wallets', id, 'The wallet')
  const wallet = (await tx.getOptional<Database['wallets']>('SELECT * FROM wallets WHERE id = ?', [
    id,
  ]))!
  if (mustBeActive && wallet.archived) {
    throw new IntegrityError(`“${wallet.name}” is archived. Bring it back to use it.`)
  }
  return wallet
}

/** For a category that is given. A row that is a correction already may be changed and restored. */
function assertNotCorrection(categoryId: string | null) {
  if (categoryId === correctionCategory.id) {
    throw new IntegrityError('Correction is only made by counting a wallet.')
  }
}

export async function readCategory(tx: WriteTx, id: string, mustBeActive = true) {
  if (id === transferCategory.id) {
    throw new IntegrityError('Transfer is only for a transfer between two wallets.')
  }
  await assertExists(tx, 'categories', id, 'The category')
  const category = (await tx.getOptional<Database['categories']>(
    'SELECT * FROM categories WHERE id = ?',
    [id],
  ))!
  if (mustBeActive && category.archived) {
    throw new IntegrityError(`“${category.name}” is archived. Bring it back to use it.`)
  }
  return category
}

/** Plus for an income category or a refund, minus for an expense category or none. A debt says it itself. */
function signOf(
  category: Database['categories'] | undefined,
  { refund = false, direction }: Pick<TransactionDraft, 'refund' | 'direction'>,
) {
  if (category?.id === debtCategory.id) {
    if (!direction) {
      throw new IntegrityError('A debt transaction is either money in or money out.')
    }
    return direction === 'in' ? 1 : -1
  }
  if (direction) {
    throw new IntegrityError('Only a debt transaction has a direction.')
  }
  if (refund && category?.kind !== 'expense') {
    throw new IntegrityError('A refund needs an expense category.')
  }
  return refund || category?.kind === 'income' ? 1 : -1
}

async function isRefund(tx: WriteTx, { amount, category_id }: Database['transactions']) {
  const category = category_id ? await readCategory(tx, category_id, false) : undefined
  return amount > 0 && category?.kind === 'expense'
}

/** A row with only what a transfer, a correction or a forgiven debt has. */
export const newRow = async (
  tx: WriteTx,
  {
    transferId,
    date,
    wallet,
    amount,
    categoryId,
    note,
    at,
  }: {
    transferId: string | null
    date: string
    wallet: Database['wallets']
    amount: number
    categoryId: string
    note: string
    at: string
  },
): Promise<Database['transactions']> => ({
  id: crypto.randomUUID(),
  date,
  wallet_id: wallet.id,
  amount,
  rate: await rateOn(tx, wallet.currency, date),
  category_id: categoryId,
  item_id: null,
  product_id: null,
  note,
  to_finish: 0,
  created_at: at,
  updated_at: at,
  event_id: null,
  shop_id: null,
  receipt_id: null,
  position: null,
  price_before_discount: null,
  quantity: null,
  unit_id: null,
  size_quantity: null,
  size_unit_id: null,
  period_start: null,
  period_end: null,
  original_amount: null,
  original_currency: null,
  transfer_id: transferId,
})

export async function insertRow(tx: WriteTx, row: Database['transactions']) {
  await tx.execute(
    'INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, product_id, note, to_finish, created_at, updated_at, event_id, shop_id, receipt_id, position, price_before_discount, quantity, unit_id, size_quantity, size_unit_id, period_start, period_end, original_amount, original_currency, transfer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      row.id,
      row.date,
      row.wallet_id,
      row.amount,
      row.rate,
      row.category_id,
      row.item_id,
      row.product_id,
      row.note,
      row.to_finish,
      row.created_at,
      row.updated_at,
      row.event_id,
      row.shop_id,
      row.receipt_id,
      row.position,
      row.price_before_discount,
      row.quantity,
      row.unit_id,
      row.size_quantity,
      row.size_unit_id,
      row.period_start,
      row.period_end,
      row.original_amount,
      row.original_currency,
      row.transfer_id,
    ],
  )
}

export function insertLink(tx: WriteTx, { table, column }: Links, link: LinkRow) {
  return tx.execute(`INSERT INTO ${table} (id, transaction_id, ${column}) VALUES (?, ?, ?)`, [
    link.id,
    link.transaction_id,
    link[column]!,
  ])
}

async function givenRateOrListed(
  tx: WriteTx,
  given: number | null | undefined,
  currency: CurrencyCode,
  date: string,
) {
  if (given === undefined || given === null) {
    return rateOn(tx, currency, date)
  }

  if (!Number.isFinite(given) || given <= 0) {
    throw new IntegrityError('A rate must be above zero.')
  }
  if ((await readMainCurrency(tx)) === currency) {
    throw new IntegrityError(mainRateReason(currency))
  }
  return given
}

async function changedRate(
  tx: WriteTx,
  old: Database['transactions'],
  given: number | null | undefined,
  currency: CurrencyCode,
  date: string,
) {
  return given === undefined && (await keepsOldRate(tx, old, currency, date))
    ? old.rate
    : givenRateOrListed(tx, given, currency, date)
}

/** Nothing stored says that a rate was typed. One that is not the list's for the old date was. */
async function keepsOldRate(
  tx: WriteTx,
  old: Database['transactions'],
  currency: CurrencyCode,
  date: string,
) {
  const { currency: oldCurrency } = await readWallet(tx, old.wallet_id, false)
  return (
    currency === oldCurrency &&
    (date === old.date || old.rate !== (await listedRate(tx, currency, old.date)))
  )
}

export async function rateOn(tx: WriteTx, currency: CurrencyCode, date: string) {
  const rate = await listedRate(tx, currency, date)
  if (rate === undefined) {
    const day = new Date(`${date}T00:00`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })
    throw new IntegrityError(`No ${currency} rate on ${day}`)
  }
  return rate
}

/** Missing when the list has none for the date. */
async function listedRate(tx: WriteTx, currency: CurrencyCode, date: string) {
  if ((await readMainCurrency(tx)) === currency) {
    return 1
  }
  const found = await tx.getOptional<{ rate: number }>(
    'SELECT rate FROM rates WHERE currency = ? AND start_date <= ? ORDER BY start_date DESC LIMIT 1',
    [currency, date],
  )
  return found?.rate
}
