import { editableAmount, type ParsedAmount } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import { amountOfPrice, formatQuantity, isMeasure, pricePerUnit } from '@/shared/quantity/quantity'
import { usualUnit, type LastUsed, type RowValues } from './pick-item'
import { wordsOf, type Product } from './quick-line'
import { quantityText } from './quantity-text'
import { pickUnit, readQuantity, readSize, type Quantity } from './read-quantity'
import { sumAmount } from './sum-amount'

interface Unit {
  id: string
  name: string
}

interface Lists {
  units: Unit[]
  products: Product[]
  lastUsed?: LastUsed
  currency: CurrencyCode
}

export type QuantityField = 'qty' | 'quantity' | 'unit' | 'size' | 'per unit'

/** What the row has, which decides what its cells take. */
export type RowQuantity = Pick<Quantity, 'unitId'> & { quantity: number | null }

type QuantityChange = Partial<Omit<Quantity, 'quantity'>> & {
  quantity?: number | null
  amount?: number
}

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
        : `No unit “${left.text}”. ${pickUnit}`,
    )
  }
  if (value.unitId) {
    return { ok: true, change: value }
  }
  const product = lists.products.find(({ id }) => id === row.productId)
  // A product made just now may not be in the lists yet, and has no usual unit.
  const isKnown = row.productId === null || product !== undefined
  const fills = isKnown && row.quantity === null && row.unitId === null
  const unit = fills ? usualUnit(row.itemId, product, lists) : {}
  return {
    ok: true,
    change: { quantity: value.quantity, ...unit },
    ...(unit.unitId && { unitFilled: true }),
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
  const unit = units.find(({ name }) => name.toLowerCase() === typed.toLowerCase())
  return unit
    ? { ok: true, change: { unitId: unit.id, ...(isMeasure(unit.id) && noSize) } }
    : refused(`No unit “${typed}”. ${pickUnit}`)
}

function readSizeCell(typed: string, units: Unit[]): QuantityReading {
  if (!typed) {
    return { ok: true, change: noSize }
  }
  const size = typed.replaceAll(/\s+/g, ' ')
  const reading = readSize(size.startsWith('(') ? size : `(${size})`, units)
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
  const found = field === 'size' ? sizeUnitOf(open) : unitOf(open, units)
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

const sizeUnitOf = (text: string) =>
  /^[\d.,]+\s?(\p{L}[^\s()]*)$/u.exec(text.replace(/^\s*\(?\s?/, ''))?.[1]

export function quantityFieldText(
  field: QuantityField,
  row: Omit<Quantity, 'quantity'> & { quantity: number | null; amount: number | null },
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
