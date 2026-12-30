import { sql } from 'kysely'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { categoriesQuery } from './categories'
import { db, powerSync } from './database'
import { eventsQuery } from './events'
import { itemsQuery } from './items'
import { makeNewNames, type WithNewNames } from './new-names'
import { peopleQuery } from './people'
import { productsQuery } from './products'
import { openNewReceipt, type ReceiptHeader } from './receipt-rows'
import { shopsQuery } from './shops'
import { tagsQuery } from './tags'
import { readWallet } from './transaction-rows'
import { insertTransaction, type TransactionDraft } from './transactions'
import { unitsQuery } from './units'

/** What a row can have its own of. Missing means that of the header. */
type OwnValues = Pick<TransactionDraft, 'walletId' | 'eventId' | 'personIds' | 'tagIds'>

/** Its unit and size are dropped when it has no quantity. */
export interface ProposedRow
  extends
    Omit<TransactionDraft, keyof OwnValues | 'date' | 'shopId' | 'direction' | 'unitFilled'>,
    Partial<OwnValues>,
    WithNewNames {
  /** Missing on a row that the scan did not read. */
  printedText?: string | null
}

/** Saves all of it or nothing, and returns the id of the receipt, which is then the open one. */
export const acceptProposal = (given: ReceiptHeader & WithNewNames, rows: ProposedRow[]) =>
  powerSync.writeTransaction(async (tx) => {
    if (rows.length === 0) {
      throw new IntegrityError('A receipt needs at least one row.')
    }
    const header = await makeNewNames(tx, given)
    // Also when every row has a wallet of its own.
    await readWallet(tx, header.walletId)
    const receiptId = crypto.randomUUID()
    await openNewReceipt(tx, receiptId, header)
    for (const [index, { printedText, ...row }] of rows.entries()) {
      await insertTransaction(
        tx,
        {
          ...row,
          walletId: row.walletId ?? header.walletId,
          eventId: row.eventId === undefined ? header.eventId : row.eventId,
          personIds: row.personIds ?? header.personIds,
          tagIds: row.tagIds ?? header.tagIds,
          ...(!row.quantity && { unitId: null, sizeQuantity: null, sizeUnitId: null }),
          date: header.date,
          shopId: header.shopId,
          unitFilled: true,
        },
        { receiptId, position: index + 1 },
        printedText,
      )
    }
    return receiptId
  })

/** The lists that a scan is sent and that its reading is matched to. A scan goes on with no page to read them live. */
export async function readScanLists() {
  const [items, products, categories, shops, units] = await Promise.all([
    itemsQuery.execute(),
    productsQuery.execute(),
    categoriesQuery.execute(),
    shopsQuery.execute(),
    unitsQuery.execute(),
  ])
  return { items, products, categories, shops, units }
}

/** What else a proposal names, for `proposalFault`. */
export async function readOtherLists() {
  const [people, events, tags, wallets] = await Promise.all([
    peopleQuery.execute(),
    eventsQuery.execute(),
    tagsQuery.execute(),
    db.selectFrom('wallets').select(['id', 'currency']).execute(),
  ])
  return { people, events, tags, wallets }
}

/**
 * One row for each spelling, with what its newest transaction by `created_at` has. Newest first, so
 * of the spellings that count as the same text the first is the newest.
 */
export const printedTextsQuery = (shopId: string) =>
  db
    .selectFrom((eb) =>
      eb
        .selectFrom('transactions')
        .select([
          'printed_text as printedText',
          'item_id as itemId',
          'product_id as productId',
          'category_id as categoryId',
          'unit_id as unitId',
          'size_quantity as sizeQuantity',
          'size_unit_id as sizeUnitId',
          'created_at as createdAt',
          'position',
          // The rows of one receipt may be saved in the same millisecond.
          sql<number>`row_number() OVER (PARTITION BY printed_text ORDER BY created_at DESC, position DESC)`.as(
            'age',
          ),
        ])
        .where('shop_id', '=', shopId)
        .where('printed_text', 'is not', null)
        .as('line'),
    )
    .select([
      'printedText',
      'itemId',
      'productId',
      'categoryId',
      'unitId',
      'sizeQuantity',
      'sizeUnitId',
    ])
    .where('age', '=', 1)
    .orderBy('createdAt', 'desc')
    .orderBy('position', 'desc')
    .$narrowType<{ printedText: string }>()

/** At most one row, the saved receipt that a paper with these three was entered as. */
export const sameReceiptQuery = ({
  shopId,
  date,
  printedTotal,
}: {
  shopId: string
  date: string
  printedTotal: number
}) =>
  db
    .selectFrom('receipts')
    .select('id')
    .where('shop_id', '=', shopId)
    .where('date', '=', date)
    .where('printed_total', '=', printedTotal)
    .limit(1)
