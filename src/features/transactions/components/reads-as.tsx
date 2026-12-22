import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { formatQuantity } from '@/shared/quantity/quantity'
import { dayHeading } from '../logic/days'
import type { MarkerNames } from '../logic/marker-text'
import { eventText, peopleText, shopText, tagsText } from '../logic/marker-text'
import { quantityText } from '../logic/quantity-text'
import type { QuickLineReading } from '../logic/quick-line'

interface ReadsAsProps {
  text: string
  reading: QuickLineReading
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  categories: { id: string; name: string }[]
  items: { id: string; name: string }[]
  names: MarkerNames
}

const sources = { typed: 'typed', top: 'set at the top', receipt: 'receipt' }

interface Row {
  field: string
  value: string
  source: string
  muted?: boolean
  warn?: boolean
}

function markerRows(
  fields: NonNullable<QuickLineReading['fields']>,
  { people, tags, events, shops }: MarkerNames,
): Row[] {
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
): Row {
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

function amountRows(fields: NonNullable<QuickLineReading['fields']>, typed: boolean): Row[] {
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

export function ReadsAs({ text, reading, wallets, categories, items, names }: ReadsAsProps) {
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

  const rows: Row[] = [
    {
      field: 'Product',
      value: product?.name ?? '—',
      source: product ? 'typed' : '',
      muted: !product,
    },
    { field: 'Item', value: item?.name ?? '—', source: item ? itemSource : '', muted: !item },
    quantityRow(fields, names.units, item?.name),
    ...amountRows(fields, typed),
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
        {rows.map(({ field, value, source, muted, warn }) => (
          <div key={field} className="flex items-baseline gap-2 py-0.5">
            <dt className="w-16 shrink-0 text-muted">{field}</dt>
            <dd className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
              <span className={cn('truncate', muted && 'text-muted', warn && 'text-caution')}>
                {value}
              </span>
              <span
                className={cn(
                  'shrink-0 text-xs',
                  source === 'receipt' ? 'text-anchor' : 'text-muted',
                )}
              >
                {source}
              </span>
            </dd>
          </div>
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
