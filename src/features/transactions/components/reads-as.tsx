import type { TypedCategory } from '../logic/category-by-name'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { NewName } from '@/shared/names/new-name'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import { formatAmount } from '@/shared/money/money'
import { formatQuantity } from '@/shared/quantity/quantity'
import { listRate, type RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import type { MarkerNames } from '../logic/marker-text'
import { eventText, peopleText, shopText, tagsText } from '../logic/marker-text'
import { periodForReading } from '../logic/period'
import { quantityText } from '../logic/quantity-text'
import type { QuickLineReading } from '../logic/quick-line'
import { newNamesOf } from '../logic/read-pieces'
import { debtRows } from '../logic/debt-reads-as'
import {
  dateRow,
  noteRow,
  originalAmountRow,
  originOf,
  readsAsSources,
  type ReadsAsField,
} from '../logic/reads-as-rows'
import { transferRows } from '../logic/transfer-reads-as'
import { ReadsAsBox } from './reads-as-box'
import { isDebt } from '../logic/is-debt'

interface ReadsAsProps {
  text: string
  reading: QuickLineReading
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  categories: TypedCategory[]
  items: Named[]
  names: MarkerNames
  rates: RateList
}

function markerRows(
  { values, sources }: NonNullable<QuickLineReading['fields']>,
  { people, tags, events, shops }: MarkerNames,
): ReadsAsField[] {
  return [
    {
      field: 'People',
      value: peopleText(values.personIds, people) || '—',
      source: sources.peopleSource ?? '',
      origin: originOf(sources.peopleSource),
      list: 'person',
      muted: values.personIds.length === 0,
    },
    {
      field: 'Tags',
      value: tagsText(values.tagIds, tags) || '—',
      source: sources.tagsSource ?? '',
      origin: originOf(sources.tagsSource),
      list: 'tag',
      muted: values.tagIds.length === 0,
    },
    {
      field: 'Event',
      value: eventText(values.eventId, events) || '—',
      source: sources.eventSource ?? '',
      origin: originOf(sources.eventSource),
      list: 'event',
      muted: !values.eventId,
    },
    {
      field: 'Shop',
      value: shopText(values.shopId, shops) || '—',
      source: sources.shopSource ?? '',
      origin: originOf(sources.shopSource),
      list: 'shop',
      muted: !values.shopId,
    },
  ]
}

function quantityRow(
  { values, sources }: NonNullable<QuickLineReading['fields']>,
  units: MarkerNames['units'],
  itemName: string | undefined,
): ReadsAsField {
  if (values.quantity === null) {
    return { field: 'Quantity', value: '—', source: '', muted: true }
  }
  const unitSources = { typed: 'typed', item: `unit last with ${itemName}`, product: 'usual unit' }
  return {
    field: 'Quantity',
    value: quantityText(values, units),
    source: sources.sizeSource ? 'typed, usual size' : unitSources[sources.unitSource ?? 'typed'],
    origin: sources.sizeSource ? 'typed' : originOf(sources.unitSource ?? 'typed'),
  }
}

function amountRows(
  fields: NonNullable<QuickLineReading['fields']>,
  typed: boolean,
): ReadsAsField[] {
  const {
    currency,
    values: { amount, priceBeforeDiscount, quantity },
    sources: { percentOff, pricePerUnit },
  } = fields
  const source =
    pricePerUnit === undefined || quantity === null
      ? 'typed'
      : `${formatQuantity(quantity)} × ${formatAmount(pricePerUnit, currency)}`
  const amountRow: ReadsAsField =
    amount === undefined
      ? { field: 'Amount', value: typed ? 'needed' : '—', source: '', muted: !typed, warn: typed }
      : {
          field: 'Amount',
          value: minusOnlyAmount(amount, currency),
          source: percentOff ? `${percentOff}% off` : source,
          origin: 'typed',
        }
  if (priceBeforeDiscount === null) {
    return [amountRow]
  }
  return [
    amountRow,
    {
      field: 'Was',
      value: minusOnlyAmount(priceBeforeDiscount, currency),
      source: percentOff ? source : 'typed',
      origin: 'typed',
    },
  ]
}

const typedRow = (field: string, value: string): ReadsAsField => ({
  field,
  value,
  source: 'typed',
  origin: 'typed',
})

function itemRows(
  item: { name: string } | undefined,
  product: { name: string } | undefined,
): ReadsAsField[] {
  const itemSource = product ? 'of the product' : 'typed'
  return [
    {
      field: 'Product',
      value: product?.name ?? '—',
      source: product ? 'typed' : '',
      origin: product ? 'typed' : undefined,
      muted: !product,
    },
    {
      field: 'Item',
      value: item?.name ?? '—',
      source: item ? itemSource : '',
      origin: item && (product ? 'filled' : 'typed'),
      list: 'item',
      muted: !item,
    },
  ]
}

/** None in a main currency wallet, whose rate is always 1. */
function rateRows(
  { currency, values: { rate, date } }: NonNullable<QuickLineReading['fields']>,
  rates: RateList,
): ReadsAsField[] {
  if (currency === rates.main) {
    return []
  }
  const listed = listRate(rates, currency, date)
  if (rate === null && listed === undefined) {
    return [{ field: 'Rate', value: 'none for this day', source: '', warn: true }]
  }
  return [
    {
      field: 'Rate',
      value: String(rate ?? listed),
      source: rate === null ? 'from your rates' : 'typed',
      origin: rate === null ? 'filled' : 'typed',
    },
  ]
}

/** The rows name a new name like any other, so it joins its list. */
function joinToLists(
  items: ReadsAsProps['items'],
  names: MarkerNames,
  newNames: NewName[],
): { items: ReadsAsProps['items']; names: MarkerNames } {
  const of = (wanted: NewName['list']) => newNames.filter(({ list }) => list === wanted)
  return {
    items: [...items, ...of('item')],
    names: {
      ...names,
      people: [...names.people, ...of('person')],
      tags: [...names.tags, ...of('tag')],
      events: [...names.events, ...of('event')],
      shops: [...names.shops, ...of('shop')],
    },
  }
}

export function ReadsAs({ text, reading, wallets, categories, rates, ...known }: ReadsAsProps) {
  const { fields, transferFields } = reading
  const { items, names } = joinToLists(known.items, known.names, newNamesOf(reading.pieces))
  if (transferFields) {
    return (
      <ReadsAsBox
        reading={reading}
        rows={transferRows(transferFields, wallets, names.tags, rates)}
      />
    )
  }
  if (!fields) {
    return null
  }
  const { values, sources } = fields
  if (isDebt(values)) {
    return <ReadsAsBox reading={reading} rows={debtRows(fields, wallets, names, rates)} />
  }
  const typed = text.trim() !== ''
  const item = items.find(({ id }) => id === values.itemId)
  const product = names.products.find(({ id }) => id === values.productId)
  const categorySources = {
    typed: 'typed',
    item: `last with ${item?.name}`,
    product: `last with ${product?.name}`,
  }
  const category = categories.find(({ id }) => id === values.categoryId)
  const wallet = wallets.find(({ id }) => id === values.walletId)

  const rows: ReadsAsField[] = [
    ...itemRows(item, product),
    quantityRow(fields, names.units, item?.name),
    ...amountRows(fields, typed),
    ...(values.periodStart === null ? [] : [typedRow('Period', periodForReading(values))]),
    ...(values.originalAmount === null ? [] : [originalAmountRow(values)]),
    ...(values.refund ? [typedRow('Refund', 'yes')] : []),
    ...rateRows(fields, rates),
    {
      field: 'Category',
      value: category?.path ?? category?.name ?? 'none',
      source: sources.categorySource ? categorySources[sources.categorySource] : '',
      origin: originOf(sources.categorySource),
      muted: !category,
    },
    {
      field: 'Wallet',
      value: wallet?.name ?? '—',
      source:
        sources.walletSource === 'typed'
          ? 'typed, this line'
          : readsAsSources[sources.walletSource],
      origin: originOf(sources.walletSource),
    },
    ...markerRows(fields, names),
    dateRow(values.date, sources.dateSource),
    noteRow(values.note),
    {
      field: 'To finish',
      value: values.toFinish ? 'yes' : 'no',
      source: sources.toFinishSource ?? '',
      origin: originOf(sources.toFinishSource),
      muted: !values.toFinish,
      warn: sources.toFinishSource === 'no category' && typed,
    },
  ]

  return <ReadsAsBox reading={reading} rows={rows} />
}
