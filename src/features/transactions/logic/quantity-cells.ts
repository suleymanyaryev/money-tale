import type { CurrencyCode } from '@/shared/money/currencies'
import { sumAmount } from '@/shared/money/sum-amount'
import {
  amountOfPrice,
  formatQuantity,
  isMeasure,
  unitNamed,
  type QuantityOrNone,
  type Unit,
} from '@/shared/quantity/quantity'
import { filledByName, usualUnitWithSize, type FillLists } from './filled-by-name'
import type { RowValues } from './pick-item'
import { wordsOf, type Product } from './read-pieces'
import { quantityText } from './quantity-text'
import { pickUnitHelp, readQuantity } from './read-quantity'

interface Lists extends FillLists {
  units: Unit[]
  products: Product[]
  currency: CurrencyCode
}

const quantityFields = ['qty', 'quantity', 'unit'] as const
type QuantityField = (typeof quantityFields)[number]

export const isQuantityField = (field: string): field is QuantityField =>
  quantityFields.some((quantityField) => quantityField === field)

type QuantityReading =
  | { ok: true; change: Partial<QuantityOrNone> & { amount?: number }; unitFilled?: boolean }
  | { ok: false; reason: string }

const noSize = { sizeQuantity: null, sizeUnitId: null }

const refused = (reason: string) => ({ ok: false as const, reason })

/** Why the cell takes no value on this row, whatever is typed. */
export const blockedOn = (field: string, { quantity }: Pick<QuantityOrNone, 'quantity'>) =>
  field === 'unit' && quantity === null ? 'Type a quantity on the row first.' : undefined

export function readQuantityField(
  field: QuantityField,
  typed: string,
  lists: Lists,
  row: RowValues,
): QuantityReading {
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
      return readUnit(typed, lists.units)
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
  const price = readPrice(words.slice(length), value, lists.currency)
  if (!price.ok) {
    return price
  }
  const product = lists.products.find(({ id }) => id === row.productId)
  if (value.unitId) {
    // A quantity that is there is never given a size, so that a size can be removed.
    const unit = row.quantity === null ? filledByName(row.itemId, product, lists).unit : undefined
    return {
      ok: true,
      change: { ...value, ...usualUnitWithSize(value, unit)?.values, ...price.change },
    }
  }
  // A product made just now may not be in the lists yet, and has no usual unit.
  const isKnown = row.productId === null || product !== undefined
  const fills = isKnown && row.quantity === null && row.unitId === null
  const unit = fills ? filledByName(row.itemId, product, lists).unit?.values : undefined
  return {
    ok: true,
    change: { quantity: value.quantity, ...unit, ...price.change },
    ...(unit && { unitFilled: true }),
  }
}

function readPrice(
  [word, extra]: { text: string }[],
  { quantity, unitId }: { quantity: number; unitId: string | null },
  currency: CurrencyCode,
): QuantityReading {
  if (!word) {
    return { ok: true, change: {} }
  }
  const isPrice = word.text.startsWith('*')
  if (!isPrice || extra) {
    return refused(
      isPrice || unitId
        ? 'Only a quantity and a price per unit go here, such as 2 pack (40 item) *150.'
        : `No unit “${word.text}”. ${pickUnitHelp}`,
    )
  }
  const price = sumAmount(word.text.slice(1), currency)
  if (!price.ok) {
    return price
  }
  const amount = price.minor > 0 ? amountOfPrice(price.minor, quantity) : 0
  return amount > 0
    ? { ok: true, change: { amount } }
    : refused('Type a price that gives an amount above zero.')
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

/** The unit name at the end of the cell, and the cell's text once a name is taken for it, which closes its bracket. */
export function typedUnit(
  field: QuantityField,
  text: string,
  units: Unit[],
): { text: string; completed: (name: string) => string } | undefined {
  if (field === 'unit') {
    return { text, completed: (name) => name }
  }
  const open = text.replace(/\)$/, '')
  const found = unitOf(open, units)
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

export function quantityFieldText(field: QuantityField, row: QuantityOrNone, units: Unit[]) {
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
  }
}
