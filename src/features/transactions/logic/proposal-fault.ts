import { goneReason } from '@/shared/errors/gone-reason'
import type { CurrencyCode } from '@/shared/money/currencies'
import { noAmountReason, type CellField, type GridField } from './cell-value'
import { proposalHeaderId, type ProposalHeader, type ProposalRow } from './proposal'
import type { Proposal } from './proposal-warnings'

type Ids = { id: string }[]

interface StoredLists {
  items: Ids
  products: Ids
  units: Ids
  shops: Ids
  people: Ids
  tags: Ids
  events: Ids
  categories: { id: string; kind: string | null }[]
  wallets: { id: string; currency: CurrencyCode }[]
}

interface Fault<Field> {
  field: Field
  reason: string
}

/** The reason, when one of the ids is in the list no more. */
const gone = (subject: string, list: Ids, ...ids: (string | null | undefined)[]) =>
  ids.some((id) => id && list.every((one) => one.id !== id)) && goneReason(subject)

/** Those that Accept makes are not stored yet. */
const withWaiting = (list: Ids, { newNames = [] }: Pick<ProposalRow, 'newNames'>) => [
  ...list,
  ...newNames,
]

const first = <Field>(...faults: [field: Field, reason: string | false][]) => {
  const found = faults.find(([, reason]) => reason)
  return found && { field: found[0], reason: found[1] as string }
}

const headerFault = (header: ProposalHeader, lists: StoredLists): Fault<CellField> | undefined =>
  first(
    ['shop name', gone('The shop', withWaiting(lists.shops, header), header.shopId)],
    ['wallet', gone('The wallet', lists.wallets, header.walletId)],
    ['tags', gone('The tag', lists.tags, ...header.tagIds)],
    ['people', gone('The person', lists.people, ...header.personIds)],
    ['event', gone('The event', lists.events, header.eventId)],
  )

function rowFault(
  row: ProposalRow,
  header: ProposalHeader,
  lists: StoredLists,
): Fault<GridField> | undefined {
  const { amount, priceBeforeDiscount } = row
  const wallet = lists.wallets.find(({ id }) => id === (row.walletId ?? header.walletId))
  const category = lists.categories.find(({ id }) => id === row.categoryId)
  const isNotAbove = Boolean(amount && priceBeforeDiscount && priceBeforeDiscount <= amount)
  return first(
    ['item', gone('The item', withWaiting(lists.items, row), row.itemId)],
    ['item', gone('The product', lists.products, row.productId)],
    // Without a quantity neither is saved.
    ['unit', Boolean(row.quantity) && gone('The unit', lists.units, row.unitId)],
    ['size', Boolean(row.quantity) && gone('The unit', lists.units, row.sizeUnitId)],
    ['amount', !amount && noAmountReason],
    ['amount', isNotAbove && 'The price before discount must be more than the amount.'],
    ['category', gone('The category', lists.categories, row.categoryId)],
    ['people', gone('The person', lists.people, ...(row.personIds ?? []))],
    ['tags', gone('The tag', lists.tags, ...(row.tagIds ?? []))],
    ['event', gone('The event', lists.events, row.eventId)],
    ['more', gone('The wallet', lists.wallets, row.walletId)],
    [
      'more',
      Boolean(row.refund) && category?.kind !== 'expense' && 'A refund needs an expense category.',
    ],
    [
      'more',
      Boolean(row.originalCurrency) &&
        row.originalCurrency === wallet?.currency &&
        'The original amount is in the currency of the wallet.',
    ],
  )
}

/**
 * The first value that the write would refuse without saying where it stands. The write has these
 * rules too, and others that a cell keeps on its own or that name what they are about.
 */
export function proposalFault(
  { header, rows }: Pick<Proposal, 'header' | 'rows'>,
  lists: StoredLists,
): (Fault<CellField> & { rowId: string }) | undefined {
  const inHeader = headerFault(header, lists)
  if (inHeader) {
    return { rowId: proposalHeaderId, ...inHeader }
  }
  for (const row of rows) {
    const fault = rowFault(row, header, lists)
    if (fault) {
      return { rowId: row.id, ...fault }
    }
  }
  return undefined
}
