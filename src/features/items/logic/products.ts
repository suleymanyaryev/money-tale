import { isMeasure, parseQuantity, unitText } from '@/shared/quantity/quantity'
import { matching, type Suggestion } from '@/shared/suggestions/suggestions'
import type { ItemRow } from './item-tree'

export interface UsualUnit {
  unitId: string | null
  /** What is inside one usual unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity: number | null
  sizeUnitId: string | null
}

export interface ProductRow extends UsualUnit {
  id: string
  name: string
  itemId: string
  /** How many transactions have it. */
  uses: number
}

export interface Unit {
  id: string
  name: string
}

type UsualUnitReading = { ok: true; usual: UsualUnit } | { ok: false; reason: string }

const refused = (reason: string) => ({ ok: false as const, reason })

const noUnit = (name: string) => refused(`No unit “${name}”. Units are made while you type a line.`)

/** Reads what `unitText` writes. */
export function readUsualUnit(text: string, units: Unit[]): UsualUnitReading {
  const unitNamed = (name: string) =>
    units.find((unit) => unit.name.toLowerCase() === name.toLowerCase())

  const typed = text.trim()
  if (!typed) {
    return { ok: true, usual: { unitId: null, sizeQuantity: null, sizeUnitId: null } }
  }
  const match = /^(\p{L}[^\s()]*)(?:\s*\(\s*([\d.,]+)\s*(\p{L}[^\s()]*)\s*\))?$/u.exec(typed)
  if (!match) {
    return refused('Type a unit, or a unit and its size, such as pack (3 kg).')
  }
  const [, unitName, number, sizeUnitName] = match
  const unit = unitNamed(unitName!)
  if (!unit) {
    return noUnit(unitName!)
  }
  if (!number || !sizeUnitName) {
    return { ok: true, usual: { unitId: unit.id, sizeQuantity: null, sizeUnitId: null } }
  }
  if (isMeasure(unit.id)) {
    return refused(`${unit.name} is a measure, and only a counted unit has a size.`)
  }
  const size = parseQuantity(number)
  if (!size.ok) {
    return size
  }
  const sizeUnit = unitNamed(sizeUnitName)
  return sizeUnit
    ? {
        ok: true,
        usual: { unitId: unit.id, sizeQuantity: size.thousandths, sizeUnitId: sizeUnit.id },
      }
    : noUnit(sizeUnitName)
}

export const moveSuggestions = (
  text: string,
  product: ProductRow,
  items: ItemRow[],
): Suggestion[] =>
  text.trim()
    ? matching(
        items.filter(({ id }) => id !== product.itemId),
        text,
      ).map(({ name }) => ({ name }))
    : []

export const mergeSuggestions = (
  text: string,
  product: ProductRow,
  products: ProductRow[],
  items: ItemRow[],
  units: Unit[],
): Suggestion[] =>
  text.trim()
    ? matching(
        products.filter(({ id }) => id !== product.id),
        text,
      ).map((other) => ({
        name: other.name,
        of: items.find(({ id }) => id === other.itemId)?.name,
        usual: unitText(other, units),
      }))
    : []
