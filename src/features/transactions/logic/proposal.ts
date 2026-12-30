import type { NewName } from '@/shared/names/new-name'
import type { Named } from '@/shared/names/named'
import {
  readSize,
  unitNamed,
  whyNoSize,
  type Unit,
  type UnitAndSize,
} from '@/shared/quantity/quantity'
import { readPrintedAmount, readPrintedQuantity } from '@/shared/receipt-reading/printed-numbers'
import type { PrintedLine, Reading } from '@/shared/receipt-reading/reading'
import { categoryByName, untypedCategories, type TypedCategory } from './category-by-name'
import type { GridRow } from './cell-value'
import { gridRows, type EmptyRow } from './grid-rows'
import type { Product } from './read-pieces'
import { earlierLine } from './printed-text'
import {
  nearMatch,
  newItem,
  noEarlierMatch,
  noItem,
  partOfEarlier,
  reasonsOfNumbers,
  unknownUnit,
  type Reason,
} from './row-reasons'
import { headerRow, type OpenReceipt } from './slip'
import type { Top } from './top'
import { byName, newName, newNameRefusal } from './typed-name'

/** With a shop that waits for Accept in `newNames`, whose stand-in id is `shopId`. */
export interface ProposalHeader extends Omit<OpenReceipt, 'id'> {
  newNames?: NewName[]
}

/** A missing wallet, event, people or tags are those of the header. */
export interface ProposedFields extends Omit<
  EmptyRow,
  'date' | 'shopId' | 'onReceipt' | 'savedAs'
> {
  /** Word for word. Null on a row that the scan did not read. */
  printedText: string | null
  /** As read, in unsigned minor units. It is no cell and is not saved. */
  unitPrice: number | null
  /** The item that waits for Accept, whose stand-in id is `itemId`. */
  newNames?: NewName[]
  /** Why the row needs a look. It has one mark, whose line lists them. */
  reasons: Reason[]
  /** As read, for matching it again with another shop. Gone once the user edited the row. */
  line?: PrintedLine
}

export interface ProposalRow extends ProposedFields {
  id: string
}

export interface RowLists {
  items: Named[]
  products: Product[]
  /** With their paths, archived ones too. */
  categories: (TypedCategory & { archived?: number })[]
  units: Unit[]
}

/** What the newest transaction with this printed text at the shop has. */
export interface EarlierLine extends UnitAndSize {
  printedText: string
  itemId: string | null
  productId: string | null
  categoryId: string | null
}

export const proposedHeader = (reading: Reading, shops: Named[], top: Top): ProposalHeader => ({
  ...shopOf(reading.shop, shops),
  date: reading.date ?? top.date,
  walletId: top.walletId,
  printedTotal: aboveZero(readPrintedAmount(reading.total ?? '')),
  eventId: null,
  personIds: [],
  tagIds: [],
  note: '',
})

const aboveZero = (value: number | null) => (value !== null && value > 0 ? value : null)

const unsigned = (value: number | null) => (value === null ? null : Math.abs(value))

function shopOf(printed: string | null, shops: Named[]) {
  const name = printed?.trim() ?? ''
  const known = byName(shops, name)
  if (known) {
    return { shopId: known.id }
  }
  // In a quick line `_` stands for a space, so no name has one.
  if (newNameRefusal('shop', name) || name.includes('_')) {
    return { shopId: null }
  }
  const made = newName('shop', name)
  return { shopId: made.id, newNames: [made] }
}

/** `earlier` are those of the shop, newest first. The quantity and the amount are always those of the line. */
export function proposedFields(
  line: PrintedLine,
  lists: RowLists,
  earlier: EarlierLine[],
): ProposedFields {
  const match = earlierLine(line.printed_text, earlier)
  const { reasons, ...named } = match
    ? fromEarlier(match.line, match.isNear, lists)
    : fromReader(line, lists)
  return {
    line,
    printedText: line.printed_text,
    ...named,
    quantity: unsigned(readPrintedQuantity(line.quantity ?? '')) || null,
    ...amountOf(line),
    unitPrice: unsigned(readPrintedAmount(line.unit_price ?? '')),
    note: '',
    reasons: [...reasons, ...reasonsOfNumbers(line)],
  }
}

type NamedFields = Pick<
  ProposedFields,
  'itemId' | 'productId' | 'newNames' | 'categoryId' | 'reasons'
> &
  UnitAndSize

const has = (list: { id: string }[], id: string | null) => list.some((one) => one.id === id)

/** What is archived or gone by now is left out. */
function fromEarlier(
  earlier: EarlierLine,
  isNear: boolean,
  { items, products, categories, units }: RowLists,
): NamedFields {
  const itemId = has(items, earlier.itemId) ? earlier.itemId : null
  const productId = itemId && has(products, earlier.productId) ? earlier.productId : null
  const active = categories.filter(({ archived }) => !archived)
  const categoryId = has(active, earlier.categoryId) ? earlier.categoryId : null
  const unitId = has(units, earlier.unitId) ? earlier.unitId : null
  const hasSize = unitId !== null && has(units, earlier.sizeUnitId)
  const sizeUnitId = hasSize ? earlier.sizeUnitId : null
  return {
    itemId,
    productId,
    categoryId,
    unitId,
    sizeQuantity: hasSize ? earlier.sizeQuantity : null,
    sizeUnitId,
    reasons: [
      ...(isNear ? [nearMatch(earlier.printedText)] : []),
      ...(itemId === earlier.itemId && productId === earlier.productId
        ? []
        : [partOfEarlier('item')]),
      ...(categoryId === earlier.categoryId ? [] : [partOfEarlier('category')]),
      ...(unitId === earlier.unitId && sizeUnitId === earlier.sizeUnitId
        ? []
        : [partOfEarlier('unit')]),
    ],
  }
}

function fromReader(line: PrintedLine, lists: RowLists): NamedFields {
  const { reason, ...item } = itemOf(line, lists)
  const unit = unitOf(line, lists.units)
  const printedUnit = line.unit?.trim()
  return {
    ...item,
    categoryId: categoryOf(line.suggestion?.category, lists.categories),
    ...unit,
    reasons: [reason, ...(printedUnit && !unit.unitId ? [unknownUnit(printedUnit)] : [])],
  }
}

function itemOf(
  { printed_text, suggestion }: PrintedLine,
  { items, products }: RowLists,
): Pick<ProposedFields, 'itemId' | 'productId' | 'newNames'> & { reason: Reason } {
  const suggested = byName(items, suggestion?.item ?? '')
  const product = byName(products, suggestion?.product ?? '')
  if (product && (!suggested || product.itemId === suggested.id)) {
    return { itemId: product.itemId, productId: product.id, reason: noEarlierMatch }
  }
  const name = printed_text.replaceAll('_', ' ').trim()
  const known = suggested ?? byName(items, name)
  if (known) {
    return { itemId: known.id, productId: null, reason: noEarlierMatch }
  }
  // An item and a product cannot share a name.
  if (newNameRefusal('item', name) || byName(products, name)) {
    return { itemId: null, productId: null, reason: noItem }
  }
  const made = newName('item', name)
  return { itemId: made.id, productId: null, newNames: [made], reason: newItem }
}

/** One that a cell offers, by its whole name, or by its path when others share the name. */
function categoryOf(name: string | null | undefined, categories: RowLists['categories']) {
  const active = categories.filter(({ archived }) => !archived)
  const found = name ? categoryByName(active, name) : undefined
  const isWhole = (found?.path ?? found?.name)?.toLowerCase() === name?.toLowerCase()
  const isTyped = found && untypedCategories[found.id] === undefined
  return isWhole && isTyped ? found.id : null
}

function unitOf({ unit: printed, size }: PrintedLine, units: Unit[]): UnitAndSize {
  const unit = unitNamed(units, printed?.trim() ?? '')
  const read = unit && size && !whyNoSize(unit) ? readSize(`(${size.trim()})`, units) : undefined
  return {
    unitId: unit?.id ?? null,
    ...(read?.ok ? read.size : { sizeQuantity: null, sizeUnitId: null }),
  }
}

/** A discount in percent is no amount, so it is not taken off. */
function amountOf({ amount, discount }: PrintedLine) {
  const printed = unsigned(readPrintedAmount(amount))
  const off = discount?.includes('%') ? null : unsigned(readPrintedAmount(discount ?? ''))
  return printed && off && off < printed
    ? { amount: printed - off, priceBeforeDiscount: printed }
    : { amount: printed, priceBeforeDiscount: null }
}

export const proposalHeaderId = 'proposal-header'

/** As `headerRow`, with an id of its own: another tab may open a receipt meanwhile. */
export const proposalHeaderRow = (header: ProposalHeader): GridRow => ({
  ...headerRow({ ...header, id: null }),
  id: proposalHeaderId,
  proposed: true,
  newNames: header.newNames,
})

export const proposalGridRows = (header: ProposalHeader, rows: ProposalRow[]): GridRow[] =>
  gridRows(
    rows.map(({ id }) => id),
    [],
    Object.fromEntries(rows.map((row) => [row.id, row])),
    header,
  ).map((row, at) => ({
    ...row,
    proposed: true,
    newNames: rows[at]!.newNames,
    reasons: [...new Set(rows[at]!.reasons.map(({ text }) => text))],
  }))

/** After the row with the cursor, and from the first one again past the last. */
export function nextToCheck(rows: ProposalRow[], currentId: string | undefined) {
  const at = rows.findIndex(({ id }) => id === currentId)
  return [...rows.slice(at + 1), ...rows.slice(0, at + 1)].find(({ reasons }) => reasons.length > 0)
}
