import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { pricePerUnit } from '@/shared/quantity/quantity'
import type { CategoryLook } from '../logic/category-looks'
import type { GridField, GridRow } from '../logic/cell-value'
import { CategoryLabel } from './category-label'

interface CellContentProps {
  row: GridRow
  field: GridField
  text: string
  /** Set when the text is the name of a product. */
  itemOfProduct: string | null | undefined
  look: CategoryLook | undefined
  currency: CurrencyCode
  rejection: { text: string; reason: string } | undefined
}

export function CellContent({
  row,
  field,
  text,
  itemOfProduct,
  look,
  currency,
  rejection,
}: CellContentProps) {
  if (rejection) {
    return <span className="truncate">{rejection.text}</span>
  }
  if (field === 'item' && itemOfProduct) {
    return (
      <span className="truncate">
        {text} <span className="ml-1 text-xs font-normal text-muted">{itemOfProduct}</span>
      </span>
    )
  }
  if (field === 'category' && look) {
    return <CategoryLabel look={look} size={24} />
  }
  if (field === 'amount') {
    return row.amount === null ? '' : formatAmount(Math.abs(row.amount), currency)
  }
  if (field === 'per unit' && row.amount !== null && row.quantity !== null) {
    return formatAmount(pricePerUnit(Math.abs(row.amount), row.quantity), currency)
  }
  return <span className="truncate">{text}</span>
}
