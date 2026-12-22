import {
  formatQuantity,
  unitText,
  type QuantityOrNone,
  type Unit,
} from '@/shared/quantity/quantity'

/** As the quick line writes it, without the `x`: `2 pack (40 item)`. Empty with no quantity. */
export const quantityText = ({ quantity, ...unit }: QuantityOrNone, units: Unit[]) =>
  quantity === null
    ? ''
    : [formatQuantity(quantity), unitText(unit, units)].filter(Boolean).join(' ')
