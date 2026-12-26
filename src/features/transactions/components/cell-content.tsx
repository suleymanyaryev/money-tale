import type { ReactNode } from 'react'
import { signedAmount, unsignedAmount } from '@/shared/money/amount-text'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { GridField, GridRow } from '../logic/cell-value'
import { isDebt } from '../logic/is-debt'
import { CategoryLabel } from './category-label'

interface CellContentProps {
  row: GridRow
  field: GridField
  text: string
  /** A second, muted line under the text. */
  below: string | undefined
  look: CategoryLook | undefined
  currency: CurrencyCode
  rejection: { text: string; reason: string } | undefined
}

export function CellContent({
  row,
  field,
  text,
  below,
  look,
  currency,
  rejection,
}: CellContentProps) {
  function content(): ReactNode {
    if (field === 'category' && look) {
      return <CategoryLabel look={look} size={24} textClassName="lg:@max-[520px]:sr-only" />
    }
    if (field === 'amount' && row.amount !== null) {
      return <AmountWithCurrency row={{ ...row, amount: row.amount }} currency={currency} />
    }
    return text
  }
  if (rejection) {
    return rejection.text
  }
  if (!below) {
    return content()
  }
  return (
    <>
      <span className="block truncate leading-4">{content()}</span>
      <span className="block truncate text-xs leading-4 font-normal text-muted">{below}</span>
    </>
  )
}

function AmountWithCurrency({
  row,
  currency,
}: {
  row: GridRow & { amount: number }
  currency: CurrencyCode
}) {
  // It has no sign until it is saved.
  if (!row.saved) {
    return unsignedAmount(row.amount, currency)
  }
  // Only a debt transaction has its sign typed, so only it shows a plus.
  return isDebt(row) ? (
    signedAmount(row.amount, currency)
  ) : (
    <span className={cn(row.amount > 0 && 'text-good')}>
      {formatAmount(row.amount, currency)} {currency}
    </span>
  )
}
