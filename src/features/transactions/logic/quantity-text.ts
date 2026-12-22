import { formatQuantity } from '@/shared/quantity/quantity'
import type { Quantity } from './read-quantity'

type Units = { id: string; name: string }[]

const nameOf = (wanted: string | null, units: Units) => units.find(({ id }) => id === wanted)?.name

/** `pack (3 kg)`, as the quick line writes it. Empty with no unit. */
export function unitText(
  { unitId, sizeQuantity, sizeUnitId }: Omit<Quantity, 'quantity'>,
  units: Units,
) {
  const size = sizeQuantity && `(${formatQuantity(sizeQuantity)} ${nameOf(sizeUnitId, units)})`
  return [nameOf(unitId, units), size].filter(Boolean).join(' ')
}

/** As the quick line writes it, without the `x`: `2 pack (40 item)`. Empty with no quantity. */
export const quantityText = (
  { quantity, ...unit }: Omit<Quantity, 'quantity'> & { quantity: number | null },
  units: Units,
) =>
  quantity === null
    ? ''
    : [formatQuantity(quantity), unitText(unit, units)].filter(Boolean).join(' ')
