import {
  readSize,
  unitNamed,
  unitText,
  whyNoSize,
  type Unit,
  type UnitAndSize,
} from '@/shared/quantity/quantity'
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

type UsualUnitReading = { ok: true; usual: UnitAndSize } | { ok: false; reason: string }

const refused = (reason: string) => ({ ok: false as const, reason })

const unitHelp = 'Units are made while you type a line.'

export function readUsualUnit(text: string, units: Unit[]): UsualUnitReading {
  const typed = text.trim().replaceAll(/\s+/g, ' ')
  if (!typed) {
    return { ok: true, usual: { unitId: null, sizeQuantity: null, sizeUnitId: null } }
  }
  const match = /^(\p{L}[^\s()]*)\s?(\(\s?[\d.,]+\s?\p{L}[^\s()]*\s?\))?$/u.exec(typed)
  if (!match) {
    return refused('Type a unit, or a unit and its size, such as pack (3 kg).')
  }
  const [, unitName, sizeText] = match
  const unit = unitNamed(units, unitName!)
  if (!unit) {
    return refused(`No unit “${unitName}”. ${unitHelp}`)
  }
  if (!sizeText) {
    return { ok: true, usual: { unitId: unit.id, sizeQuantity: null, sizeUnitId: null } }
  }
  const noSize = whyNoSize(unit)
  if (noSize) {
    return refused(noSize)
  }
  const size = readSize(sizeText, units, unitHelp)
  return size.ok ? { ok: true, usual: { unitId: unit.id, ...size.size } } : size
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
