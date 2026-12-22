import { formatQuantity } from '@/shared/quantity/quantity'
import type { Quantity } from './read-quantity'

/** As the quick line writes it, without the `x`: `2 pack (40 item)`. Empty with no quantity. */
export function quantityText(
  {
    quantity,
    unitId,
    sizeQuantity,
    sizeUnitId,
  }: Omit<Quantity, 'quantity'> & { quantity: number | null },
  units: { id: string; name: string }[],
) {
  if (quantity === null) {
    return ''
  }
  const nameOf = (wanted: string | null) => units.find(({ id }) => id === wanted)?.name
  const unit = nameOf(unitId)
  const size = sizeQuantity && `(${formatQuantity(sizeQuantity)} ${nameOf(sizeUnitId)})`
  return [formatQuantity(quantity), unit, size].filter(Boolean).join(' ')
}
