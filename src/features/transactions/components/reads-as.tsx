import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { formatQuantity } from '@/shared/quantity/quantity'
import { dayHeading } from '../logic/days'
import { listRate, type RateList } from '../logic/list-rate'
import type { MarkerNames } from '../logic/marker-text'
import { eventText, peopleText, shopText, tagsText } from '../logic/marker-text'
import { shownOriginalAmount } from '../logic/original-amount'
import { periodForReading } from '../logic/period'
import { quantityText } from '../logic/quantity-text'
import type { QuickLineReading } from '../logic/quick-line'
import { ReadsAsRow, type ReadsAsField } from './reads-as-row'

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

export function ReadsAs({ text, reading, wallets, categories, items, names, rates }: ReadsAsProps) {
  const { fields } = reading
  if (!fields) {
    return null
  }
  const unreadable = reading.pieces.filter((piece) => piece.kind === 'unreadable')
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

  return (
    <section
      aria-label="Reads as"
      className={cn(
        'relative rounded-xl border bg-surface px-3 py-2 text-[13px]',
        unreadable.length > 0 ? 'border-danger-edge' : 'border-edge',
      )}
    >
      <h2 className="mb-1 flex items-center justify-between text-xs font-semibold text-muted">
        Reads as
        {reading.draft && <span className="font-normal text-good">ready, Enter saves</span>}
      </h2>
      <dl>
        {rows.map((row) => (
          <ReadsAsRow key={row.field} {...row} />
        ))}
      </dl>
      {/* Outside the flow where the panel sits beside the quick line, which a taller panel would push up. */}
      <div className="grid gap-1 max-sm:mt-1 sm:absolute sm:inset-x-0 sm:bottom-full sm:z-30 sm:mb-1 sm:*:shadow-lg">
        {reading.warnings.map((warning) => (
          <p key={warning} className="rounded-ui bg-notice-soft px-2 py-1 text-xs text-caution">
            {warning}
          </p>
        ))}
        {unreadable.map((piece) => (
          <p key={piece.start} className="rounded-ui bg-danger-soft px-2 py-1 text-xs text-danger">
            <b>{text.slice(piece.start, piece.end)}</b> cannot be read: {piece.reason}
          </p>
        ))}
      </div>
    </section>
  )
}
