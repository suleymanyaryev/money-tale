import { editableAmount, type ParsedAmount } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import {
  amountOfPrice,
  formatQuantity,
  isMeasure,
  pricePerUnit,
  readSize,
  unitNamed,
  type QuantityOrNone,
  type Unit,
} from '@/shared/quantity/quantity'
import { filledByName, usualUnitWithSize, type FillLists } from './filled-by-name'
import type { RowValues } from './pick-item'
import { wordsOf, type Product } from './read-pieces'
import { quantityText } from './quantity-text'
import { pickUnitHelp, readQuantity, typedSizeUnit } from './read-quantity'
import { sumAmount } from '@/shared/money/sum-amount'

interface Lists extends FillLists {
  units: Unit[]
  products: Product[]
  currency: CurrencyCode
}

const quantityFields = ['qty', 'quantity', 'unit', 'size', 'per unit'] as const
type QuantityField = (typeof quantityFields)[number]

export const isQuantityField = (field: string): field is QuantityField =>
  quantityFields.some((quantityField) => quantityField === field)

/** What the row has, which decides what its cells take. */
export type RowQuantity = Pick<QuantityOrNone, 'quantity' | 'unitId'>

type QuantityChange = Partial<QuantityOrNone> & { amount?: number }

type QuantityReading =
  { ok: true; change: QuantityChange; unitFilled?: boolean } | { ok: false; reason: string }

const noSize = { sizeQuantity: null, sizeUnitId: null }

const refused = (reason: string) => ({ ok: false as const, reason })

/** Why the cell takes no value on this row, whatever is typed. */
export function blockedOn(field: string, { quantity, unitId }: RowQuantity) {
  if (quantity === null && (field === 'unit' || field === 'per unit')) {
    return 'Type a quantity on the row first.'
  }
  if (field === 'size' && (unitId === null || isMeasure(unitId))) {
    return 'A size needs a counted unit on the row, such as pack.'
  }
  return undefined
}

export function readQuantityField(
  field: QuantityField,
  typed: string,
  lists: Lists,
  row: RowValues,
): QuantityReading {
  const { units, currency } = lists
  const blocked = typed ? blockedOn(field, row) : undefined
  if (blocked) {
    return refused(blocked)
  }
  switch (field) {
    case 'qty':
    case 'quantity': {
      return readWhole(typed, lists, row)
    }
    case 'unit': {
      return readUnit(typed, units)
    }
    case 'size': {
      return readSizeCell(typed, units)
    }
    case 'per unit': {
      return typed ? readPrice(sumAmount(typed, currency), row) : { ok: true, change: {} }
    }
  }
}

function readWhole(typed: string, lists: Lists, row: RowValues): QuantityReading {
  if (!typed) {
    return { ok: true, change: { quantity: null, unitId: null, ...noSize } }
  }
  const text = withX(typed)
  if (!text) {
    return refused('Type a number, such as 1.21, or a whole quantity, such as 2 pack (40 item).')
  }
  const words = wordsOf(text)
  const { length, reading } = readQuantity(words, lists.units)
  if (!reading.ok) {
    return reading
  }
  const { value } = reading
  const left = words[length]
  if (left) {
    return refused(
      value.unitId
        ? 'Only a quantity goes here, such as 2 pack (40 item).'
        : `No unit “${left.text}”. ${pickUnitHelp}`,
    )
  }
  const product = lists.products.find(({ id }) => id === row.productId)
  if (value.unitId) {
    // A quantity that is there is never given a size, so that a size can be removed.
    const unit = row.quantity === null ? filledByName(row.itemId, product, lists).unit : undefined
    return { ok: true, change: { ...value, ...usualUnitWithSize(value, unit)?.values } }
  }
  // A product made just now may not be in the lists yet, and has no usual unit.
  const isKnown = row.productId === null || product !== undefined
  const fills = isKnown && row.quantity === null && row.unitId === null
  const unit = fills ? filledByName(row.itemId, product, lists).unit?.values : undefined
  return {
    ok: true,
    change: { quantity: value.quantity, ...unit },
    ...(unit && { unitFilled: true }),
  }
}

/** As the quick line reads it. Undefined when no number follows. */
function withX(text: string) {
  const line = text.trimStart().replace(/^x?/i, 'x')
  return /^x[\d.,]/.test(line) ? line : undefined
}

function readUnit(typed: string, units: Unit[]): QuantityReading {
  if (!typed) {
    return { ok: true, change: { unitId: null, ...noSize } }
  }
  const unit = unitNamed(units, typed)
  return unit
    ? { ok: true, change: { unitId: unit.id, ...(isMeasure(unit.id) && noSize) } }
    : refused(`No unit “${typed}”. ${pickUnitHelp}`)
}

function readSizeCell(typed: string, units: Unit[]): QuantityReading {
  if (!typed) {
    return { ok: true, change: noSize }
  }
  const size = typed.replaceAll(/\s+/g, ' ')
  const reading = readSize(size.startsWith('(') ? size : `(${size})`, units, pickUnitHelp)
  return reading.ok ? { ok: true, change: reading.size } : reading
}

function readPrice(price: ParsedAmount, { quantity }: RowQuantity): QuantityReading {
  if (!price.ok) {
    return price
  }
  const amount = price.minor > 0 ? amountOfPrice(price.minor, quantity!) : 0
  return amount > 0
    ? { ok: true, change: { amount } }
    : refused('Type a price that gives an amount above zero.')
}

/** The unit name at the end of the cell, and the cell's text once a name is taken for it, which closes its bracket. */
export function typedUnit(
  field: QuantityField,
  text: string,
  units: Unit[],
): { text: string; completed: (name: string) => string } | undefined {
  if (field === 'per unit') {
    return undefined
  }
  if (field === 'unit') {
    return { text, completed: (name) => name }
  }
  const open = text.replace(/\)$/, '')
  const found = field === 'size' ? typedSizeUnit(open) : unitOf(open, units)
  if (!found) {
    return undefined
  }
  const before = open.slice(0, open.length - found.length)
  return {
    text: found,
    completed: (name) => `${before}${name}${before.includes('(') ? ')' : ''}`,
  }
}

function unitOf(text: string, units: Unit[]) {
  const line = withX(text)
  const typing = line && readQuantity(wordsOf(line), units).typing
  return typing && typing.end === line.length ? typing.text : undefined
}

export function quantityFieldText(
  field: QuantityField,
  row: QuantityOrNone & { amount: number | null },
  units: Unit[],
  currency: CurrencyCode,
) {
  switch (field) {
    case 'qty': {
      return row.quantity === null ? '' : formatQuantity(row.quantity)
    }
    case 'quantity': {
      return quantityText(row, units)
    }
    case 'unit': {
      return units.find(({ id }) => id === row.unitId)?.name ?? ''
    }
    case 'size': {
      return quantityText({ quantity: row.sizeQuantity, unitId: row.sizeUnitId, ...noSize }, units)
    }
    case 'per unit': {
      return row.amount === null || row.quantity === null
        ? ''
        : editableAmount(pricePerUnit(Math.abs(row.amount), row.quantity), currency)
    }
  }
}
