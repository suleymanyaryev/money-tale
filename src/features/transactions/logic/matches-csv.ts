import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount } from '@/shared/money/money'
import { compareNames } from '@/shared/names/compare-names'
import { formatQuantity } from '@/shared/quantity/quantity'

export interface CsvRow {
  date: string
  wallet: string
  /** Whole minor units of `currency`. */
  amount: number
  currency: CurrencyCode
  category: string | null
  parentCategory: string | null
  item: string | null
  product: string | null
  /** Whole thousandths, as `size` is. */
  quantity: number | null
  unit: string | null
  size: number | null
  sizeUnit: string | null
  /** A JSON list of names, as `tags` is. */
  people: string
  tags: string
  event: string | null
  shop: string | null
  note: string
  toFinish: number
  periodStart: string | null
  periodEnd: string | null
  originalAmount: number | null
  originalCurrency: CurrencyCode | null
  rate: number
  receiptId: string | null
  transferId: string | null
}

const decimal = (thousandths: number | null) =>
  thousandths === null ? '' : formatQuantity(thousandths)

/** In the order the screen shows them. */
const names = (list: string) => (JSON.parse(list) as string[]).toSorted(compareNames).join(', ')

const columns: [string, (row: CsvRow) => string | number | null][] = [
  ['date', (row) => row.date],
  ['wallet', (row) => row.wallet],
  ['amount', (row) => editableAmount(row.amount, row.currency)],
  ['currency', (row) => row.currency],
  ['category', (row) => row.category],
  ['parent category', (row) => row.parentCategory],
  ['item', (row) => row.item],
  ['product', (row) => row.product],
  ['quantity', (row) => decimal(row.quantity)],
  ['unit', (row) => row.unit],
  ['size', (row) => decimal(row.size)],
  ['size unit', (row) => row.sizeUnit],
  ['people', (row) => names(row.people)],
  ['tags', (row) => names(row.tags)],
  ['event', (row) => row.event],
  ['shop', (row) => row.shop],
  ['note', (row) => row.note],
  ['to finish', (row) => (row.toFinish ? 'yes' : '')],
  ['period start', (row) => row.periodStart],
  ['period end', (row) => row.periodEnd],
  [
    'original amount',
    ({ originalAmount, originalCurrency }) =>
      originalAmount === null || originalCurrency === null
        ? ''
        : editableAmount(originalAmount, originalCurrency),
  ],
  ['original currency', (row) => row.originalCurrency],
  ['rate', (row) => row.rate],
  ['receipt id', (row) => row.receiptId],
  ['transfer id', (row) => row.transferId],
]

const cell = (value: string | number | null) => {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

// Excel reads a file as UTF-8 only when it starts with this mark.
const byteOrderMark = '\u{FEFF}'

export const matchesCsv = (rows: CsvRow[]) =>
  `${byteOrderMark}${[
    columns.map(([name]) => name),
    ...rows.map((row) => columns.map(([, value]) => value(row))),
  ]
    .map((cells) => `${cells.map((value) => cell(value)).join(',')}\r\n`)
    .join('')}`
