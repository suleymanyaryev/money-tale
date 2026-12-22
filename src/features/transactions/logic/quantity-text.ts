import { formatQuantity, unitText } from '@/shared/quantity/quantity'
import type { Quantity } from './read-quantity'

/** As the quick line writes it, without the `x`: `2 pack (40 item)`. Empty with no quantity. */
export const quantityText = (
  { quantity, ...unit }: Omit<Quantity, 'quantity'> & { quantity: number | null },
  units: { id: string; name: string }[],
) =>
  quantity === null
    ? ''
    : [formatQuantity(quantity), unitText(unit, units)].filter(Boolean).join(' ')
