import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatSignedAmount } from '@/shared/money/amount-text'
import { formatAmount } from '@/shared/money/money'
import { pricePerUnit } from '@/shared/quantity/quantity'
import type { CategoryLook } from '../logic/category-looks'
import type { GridField, GridRow } from '../logic/cell-value'
import { CategoryLabel } from './category-label'

interface CellContentProps {
  row: GridRow
  field: GridField
  text: string
  /** Only in the item cell, when its text is the name of a product. */
  itemOfProduct: string | undefined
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
  if (itemOfProduct) {
    return (
      <span className="truncate">
        {text} <span className="ml-1 text-xs font-normal text-muted">{itemOfProduct}</span>
      </span>
    )
  }
  if (field === 'category' && look) {
    return <CategoryLabel look={look} size={24} />
  }
  if (field === 'amount' && row.amount !== null) {
    return row.categoryId === debtCategory.id
      ? formatSignedAmount(row.amount, currency)
      : formatAmount(Math.abs(row.amount), currency)
  }
  if (field === 'per unit' && row.amount !== null && row.quantity !== null) {
    return formatAmount(pricePerUnit(Math.abs(row.amount), row.quantity), currency)
  }
  return <span className="truncate">{text}</span>
}
