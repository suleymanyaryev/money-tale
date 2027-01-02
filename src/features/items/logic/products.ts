import {
  readSize,
  unitNamed,
  unitText,
  whyNoSize,
  whyNotUnitName,
  type Unit,
  type UnitAndSize,
} from '@/shared/quantity/quantity'
import { compareNames } from '@/shared/names/compare-names'
import { matching, type Suggestion } from '@/shared/suggestions/suggestions'
import type { ItemRow } from './item-tree'

/** Its unit and size are its usual ones. */
export interface Product extends UnitAndSize {
  id: string
  name: string
  itemId: string
  /** How many transactions have it. */
  uses: number
}

/** Sorted here, as the items are: the query's order puts Ç, Ä and the like after Z. */
export const productsOf = (itemId: string, products: Product[]) =>
  products
    .filter((product) => product.itemId === itemId)
    .toSorted((a, b) => compareNames(a.name, b.name))

type UsualUnitReading =
  | { ok: true; usual: UnitAndSize }
  /** `missing` names a unit that does not exist and could be made. */
  | { ok: false; reason: string; missing?: string }

const refused = (reason: string) => ({ ok: false as const, reason })

const refusedUnit = (reason: string, name: string) =>
  whyNotUnitName(name) ? refused(reason) : { ...refused(reason), missing: name }

export function readUsualUnit(text: string, units: Unit[]): UsualUnitReading {
  const typed = text.trim().replaceAll(/\s+/g, ' ')
  if (!typed) {
    return { ok: true, usual: { unitId: null, sizeQuantity: null, sizeUnitId: null } }
  }
  const match = /^(\p{L}[^\s()]*)\s?(\(\s?[\d.,]+\s?\p{L}[^\s()]*\s?\))?$/u.exec(typed)
  if (!match) {
    return refused('not a unit, such as pack (3 kg)')
  }
  const [, unitName, sizeText] = match
  const unit = unitNamed(units, unitName!)
  if (!unit) {
    return refusedUnit('no unit', unitName!)
  }
  if (!sizeText) {
    return { ok: true, usual: { unitId: unit.id, sizeQuantity: null, sizeUnitId: null } }
  }
  const noSize = whyNoSize(unit)
  if (noSize) {
    return refused(noSize)
  }
  const size = readSize(sizeText, units)
  if (size.ok) {
    return { ok: true, usual: { unitId: unit.id, ...size.size } }
  }
  return size.noUnit ? refusedUnit(size.reason, size.noUnit) : refused(size.reason)
}

export const moveSuggestions = (text: string, product: Product, items: ItemRow[]): Suggestion[] =>
  text.trim()
    ? matching(
        items.filter(({ id }) => id !== product.itemId),
        text,
      ).map(({ name }) => ({ name }))
    : []

export const mergeSuggestions = (
  text: string,
  product: Product,
  products: Product[],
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
