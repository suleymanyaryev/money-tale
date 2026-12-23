import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { formatQuantity } from '@/shared/quantity/quantity'
import { dayHeading } from '../logic/days'
import { transferRateText } from '../logic/transfer-rate'
import { listRate, type RateList } from '../logic/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import { eventText, peopleText, shopText, tagsText } from '../logic/marker-text'
import { shownOriginalAmount } from '../logic/original-amount'
import { periodForReading } from '../logic/period'
import { quantityText } from '../logic/quantity-text'
import type { QuickLineReading } from '../logic/quick-line'
import type { TransferFields } from '../logic/read-transfer'
import { ReadsAsBox } from './reads-as-box'
import type { ReadsAsField } from './reads-as-row'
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

const sources = { typed: 'typed', top: 'set at the top', receipt: 'receipt' }

function markerRows(
  fields: NonNullable<QuickLineReading['fields']>,
  { people, tags, events, shops }: MarkerNames,
): ReadsAsField[] {
  return [
    {
      field: 'People',
      value: peopleText(fields.personIds, people) || '—',
      source: fields.peopleSource ?? '',
      muted: fields.personIds.length === 0,
    },
    {
      field: 'Tags',
      value: tagsText(fields.tagIds, tags) || '—',
      source: fields.tagsSource ?? '',
      muted: fields.tagIds.length === 0,
    },
    {
      field: 'Event',
      value: eventText(fields.eventId, events) || '—',
      source: fields.eventSource ?? '',
      muted: !fields.eventId,
    },
    {
      field: 'Shop',
      value: shopText(fields.shopId, shops) || '—',
      source: fields.shopSource ?? '',
      muted: !fields.shopId,
    },
  ]
}

function quantityRow(
  fields: NonNullable<QuickLineReading['fields']>,
  units: MarkerNames['units'],
  itemName: string | undefined,
): ReadsAsField {
  if (fields.quantity === null) {
    return { field: 'Quantity', value: '—', source: '', muted: true }
  }
  const unitSources = { typed: 'typed', item: `unit last with ${itemName}`, product: 'usual unit' }
  return {
    field: 'Quantity',
    value: quantityText(fields, units),
    source: unitSources[fields.unitSource ?? 'typed'],
  }
}

function amountRows(
  fields: NonNullable<QuickLineReading['fields']>,
  typed: boolean,
): ReadsAsField[] {
  const { amount, priceBeforeDiscount, percentOff, pricePerUnit, quantity, currency } = fields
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
  { rate, currency, date }: NonNullable<QuickLineReading['fields']>,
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

function exchangeRows({
  toCurrency,
  currency,
  amountIn,
  transferRate,
  rateSource,
}: TransferFields): ReadsAsField[] {
  if (!toCurrency || toCurrency === currency) {
    return []
  }
  return [
    transferAmount(
      'Amount in',
      amountIn,
      toCurrency,
      rateSource === 'typed' ? 'worked out' : 'typed',
    ),
    {
      field: 'Rate',
      value: transferRate ? transferRateText(transferRate) : '—',
      source: (transferRate && rateSource) ?? '',
      muted: !transferRate,
    },
  ]
}

/** Every half stores the rate of its wallet's currency, also when the two amounts give their own. */
const transferRateRows = (
  { fromWalletId, currency, toCurrency, date }: TransferFields,
  rates: RateList,
) => missingRateRows([fromWalletId && currency, toCurrency], date, rates)

const missingRateRows = (
  currencies: (CurrencyCode | '' | undefined)[],
  date: string,
  rates: RateList,
): ReadsAsField[] =>
  [...new Set(currencies)]
    .filter((of) => of && listRate(rates, of, date) === undefined)
    .map((of) => ({ field: `${of} rate`, value: 'none for this day', source: '', warn: true }))

const transferAmount = (
  field: string,
  amount: number | undefined,
  currency: CurrencyCode,
  source: string,
): ReadsAsField =>
  amount === undefined
    ? { field, value: 'needed', source: '', warn: true }
    : { field, value: `${formatAmount(amount, currency)} ${currency}`, source }

function transferRows(
  fields: TransferFields,
  wallets: ReadsAsProps['wallets'],
  tags: MarkerNames['tags'],
  rates: RateList,
): ReadsAsField[] {
  const { fromWalletId, toWalletId, amountOut, fee, currency, tagIds, date, dateSource, note } =
    fields
  const exchange = exchangeRows(fields)
  const side = (field: 'From' | 'To', walletId: string | undefined): ReadsAsField => {
    const wallet = wallets.find(({ id }) => id === walletId)
    return wallet
      ? { field, value: wallet.name, source: 'typed' }
      : { field, value: 'needed', source: '', warn: true }
  }
  return [
    side('From', fromWalletId),
    side('To', toWalletId),
    transferAmount(exchange.length > 0 ? 'Amount out' : 'Amount', amountOut, currency, 'typed'),
    ...exchange,
    ...transferRateRows(fields, rates),
    fee === undefined
      ? { field: 'Fee', value: '—', source: '', muted: true }
      : { field: 'Fee', value: `${formatAmount(fee, currency)} ${currency}`, source: 'typed' },
    {
      field: 'Tags',
      value: tagsText(tagIds, tags) || '—',
      source: tagIds.length > 0 ? 'typed' : '',
      muted: tagIds.length === 0,
    },
    { field: 'Date', value: dayHeading(date), source: sources[dateSource] },
    { field: 'Note', value: note || '—', source: note ? 'typed' : '', muted: !note },
  ]
}

const directionTexts = {
  out: { field: 'Money out', side: 'to' },
  in: { field: 'Money in', side: 'from' },
}

function debtAmountRow(
  { amount, currency, direction }: NonNullable<QuickLineReading['fields']>,
  personName: string | undefined,
): ReadsAsField {
  if (amount === undefined) {
    return { field: 'Amount', value: 'needed', source: '', warn: true }
  }
  const value = `${formatAmount(amount, currency)} ${currency}`
  if (!direction) {
    return { field: 'Amount', value, source: 'needs a sign, + or -', warn: true }
  }
  const { field, side } = directionTexts[direction]
  return {
    field: personName ? `${field} ${side} ${personName}` : field,
    value,
    source: 'typed',
  }
}

function debtRows(
  fields: NonNullable<QuickLineReading['fields']>,
  wallets: ReadsAsProps['wallets'],
  { people, tags }: MarkerNames,
  rates: RateList,
): ReadsAsField[] {
  const { personIds, walletId, walletSource, tagIds, currency, date, dateSource, note } = fields
  const [person, second] = personIds.map((wanted) => people.find(({ id }) => id === wanted)?.name)
  const personSource = person ? 'typed' : ''
  return [
    { field: 'Category', value: debtCategory.name, source: 'typed' },
    {
      field: 'Person',
      value: peopleText(personIds, people) || 'needed',
      source: second ? 'only one' : personSource,
      warn: !person || second !== undefined,
    },
    debtAmountRow(fields, second ? undefined : person),
    {
      field: 'Wallet',
      value: wallets.find(({ id }) => id === walletId)?.name ?? '—',
      source: walletSource === 'typed' ? 'typed, this line' : sources[walletSource],
    },
    ...missingRateRows([currency], date, rates),
    ...(fields.originalAmount === null
      ? []
      : [{ field: 'Original amount', value: shownOriginalAmount(fields), source: 'typed' }]),
    {
      field: 'Tags',
      value: tagsText(tagIds, tags) || '—',
      source: tagIds.length > 0 ? 'typed' : '',
      muted: tagIds.length === 0,
    },
    { field: 'Date', value: dayHeading(date), source: sources[dateSource] },
    { field: 'Note', value: note || '—', source: note ? 'typed' : '', muted: !note },
  ]
}

export function ReadsAs({ text, reading, wallets, categories, items, names, rates }: ReadsAsProps) {
  const { fields, transferFields } = reading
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
  if (isDebt(fields)) {
    return (
      <ReadsAsBox text={text} reading={reading} rows={debtRows(fields, wallets, names, rates)} />
    )
  }
  const typed = text.trim() !== ''
  const item = items.find(({ id }) => id === fields.itemId)
  const product = names.products.find(({ id }) => id === fields.productId)
  const itemSource = product ? 'of the product' : 'typed'
  const categorySources = {
    typed: 'typed',
    item: `last with ${item?.name}`,
    product: `last with ${product?.name}`,
  }
  const category = categories.find(({ id }) => id === fields.categoryId)
  const wallet = wallets.find(({ id }) => id === fields.walletId)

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
    ...(fields.periodStart === null
      ? []
      : [{ field: 'Period', value: periodForReading(fields), source: 'typed' }]),
    ...(fields.originalAmount === null
      ? []
      : [{ field: 'Original amount', value: shownOriginalAmount(fields), source: 'typed' }]),
    ...(fields.refund ? [{ field: 'Refund', value: 'yes', source: 'typed' }] : []),
    ...rateRows(fields, rates),
    {
      field: 'Category',
      value: category?.name ?? 'none',
      source: fields.categorySource ? categorySources[fields.categorySource] : '',
      muted: !category,
    },
    {
      field: 'Wallet',
      value: wallet?.name ?? '—',
      source: fields.walletSource === 'typed' ? 'typed, this line' : sources[fields.walletSource],
    },
    ...markerRows(fields, names),
    {
      field: 'Date',
      value: dayHeading(fields.date),
      source: sources[fields.dateSource],
    },
    {
      field: 'Note',
      value: fields.note || '—',
      source: fields.note ? 'typed' : '',
      muted: !fields.note,
    },
    {
      field: 'To finish',
      value: fields.toFinish ? 'yes' : 'no',
      source: fields.toFinishSource ?? '',
      muted: !fields.toFinish,
      warn: fields.toFinishSource === 'no category' && typed,
    },
  ]

  return <ReadsAsBox text={text} reading={reading} rows={rows} />
}
