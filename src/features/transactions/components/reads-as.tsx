import type { CurrencyCode } from '@/shared/money/currencies'
import type { NewName } from '@/shared/names/new-name'
import { formatAmount } from '@/shared/money/money'
import { formatQuantity } from '@/shared/quantity/quantity'
import { listRate, type RateList } from '@/shared/money/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import { eventText, peopleText, shopText, tagsText } from '../logic/marker-text'
import { shownOriginalAmount } from '../logic/original-amount'
import { periodForReading } from '../logic/period'
import { quantityText } from '../logic/quantity-text'
import type { QuickLineReading } from '../logic/quick-line'
import { newNamesOf } from '../logic/read-pieces'
import { debtRows } from '../logic/debt-reads-as'
import { dateRow, noteRow, readsAsSources, type ReadsAsField } from '../logic/reads-as-rows'
import { transferRows } from '../logic/transfer-reads-as'
import { ReadsAsBox } from './reads-as-box'
import { isDebt } from '../logic/is-debt'

interface ReadsAsProps {
  text: string
  reading: QuickLineReading
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  categories: { id: string; name: string }[]
  items: { id: string; name: string }[]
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
      muted: values.personIds.length === 0,
    },
    {
      field: 'Tags',
      value: tagsText(values.tagIds, tags) || '—',
      source: sources.tagsSource ?? '',
      muted: values.tagIds.length === 0,
    },
    {
      field: 'Event',
      value: eventText(values.eventId, events) || '—',
      source: sources.eventSource ?? '',
      muted: !values.eventId,
    },
    {
      field: 'Shop',
      value: shopText(values.shopId, shops) || '—',
      source: sources.shopSource ?? '',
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
  const amountRow =
    amount === undefined
      ? { field: 'Amount', value: typed ? 'needed' : '—', source: '', muted: !typed, warn: typed }
      : {
          field: 'Amount',
          value: `${formatAmount(amount, currency)} ${currency}`,
          source: percentOff ? `${percentOff}% off` : source,
        }
  if (priceBeforeDiscount === null) {
    return [amountRow]
  }
  return [
    amountRow,
    {
      field: 'Was',
      value: `${formatAmount(priceBeforeDiscount, currency)} ${currency}`,
      source: percentOff ? source : 'typed',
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
    },
  ]
}

/** The rows name a new name like any other, so it joins its list. */
function withNewNames(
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
      events: [
        ...names.events,
        ...of('event').map((event) => ({ ...event, startDate: null, endDate: null })),
      ],
      shops: [...names.shops, ...of('shop')],
    },
  }
}

export function ReadsAs({ text, reading, wallets, categories, rates, ...known }: ReadsAsProps) {
  const { fields, transferFields } = reading
  const { items, names } = withNewNames(known.items, known.names, newNamesOf(reading.pieces))
  if (transferFields) {
    return (
      <ReadsAsBox
        text={text}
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
    return (
      <ReadsAsBox text={text} reading={reading} rows={debtRows(fields, wallets, names, rates)} />
    )
  }
  const typed = text.trim() !== ''
  const item = items.find(({ id }) => id === values.itemId)
  const product = names.products.find(({ id }) => id === values.productId)
  const itemSource = product ? 'of the product' : 'typed'
  const categorySources = {
    typed: 'typed',
    item: `last with ${item?.name}`,
    product: `last with ${product?.name}`,
  }
  const category = categories.find(({ id }) => id === values.categoryId)
  const wallet = wallets.find(({ id }) => id === values.walletId)

  const rows: ReadsAsField[] = [
    {
      field: 'Product',
      value: product?.name ?? '—',
      source: product ? 'typed' : '',
      muted: !product,
    },
    { field: 'Item', value: item?.name ?? '—', source: item ? itemSource : '', muted: !item },
    quantityRow(fields, names.units, item?.name),
    ...amountRows(fields, typed),
    ...(values.periodStart === null
      ? []
      : [{ field: 'Period', value: periodForReading(values), source: 'typed' }]),
    ...(values.originalAmount === null
      ? []
      : [{ field: 'Original amount', value: shownOriginalAmount(values), source: 'typed' }]),
    ...(values.refund ? [{ field: 'Refund', value: 'yes', source: 'typed' }] : []),
    ...rateRows(fields, rates),
    {
      field: 'Category',
      value: category?.name ?? 'none',
      source: sources.categorySource ? categorySources[sources.categorySource] : '',
      muted: !category,
    },
    {
      field: 'Wallet',
      value: wallet?.name ?? '—',
      source:
        sources.walletSource === 'typed'
          ? 'typed, this line'
          : readsAsSources[sources.walletSource],
    },
    ...markerRows(fields, names),
    dateRow(values.date, sources.dateSource),
    noteRow(values.note),
    {
      field: 'To finish',
      value: values.toFinish ? 'yes' : 'no',
      source: sources.toFinishSource ?? '',
      muted: !values.toFinish,
      warn: sources.toFinishSource === 'no category' && typed,
    },
  ]

  return <ReadsAsBox text={text} reading={reading} rows={rows} />
}
