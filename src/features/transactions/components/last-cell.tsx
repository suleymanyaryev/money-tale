import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { GridRow } from '../logic/cell-value'
import { lastLook } from '../logic/column-looks'
import { changeText, lastPlaceText, type LastPrice } from '../logic/last-price'

interface LastCellProps {
  row: GridRow
  last: LastPrice | undefined
  shops: { id: string; name: string }[]
  units: { id: string; name: string }[]
  currency: CurrencyCode
}

export function LastCell({ row, last, shops, units, currency }: LastCellProps) {
  if (!last) {
    return <td role="gridcell" className={lastLook} />
  }
  const { price, unitId, change } = last
  // A row in g has the price per kg.
  const unit = unitId === row.unitId ? undefined : units.find(({ id }) => id === unitId)
  return (
    <td role="gridcell" title={lastPlaceText(last, shops, row.date)} className={lastLook}>
      <span className="block truncate">
        {formatAmount(price, currency)}
        {unit && <span className="text-muted">/{unit.name}</span>}
        {change && (
          <>
            {' '}
            <span
              className={cn(
                'text-xs font-semibold',
                { dearer: 'text-danger', cheaper: 'text-good', equal: 'text-muted' }[change.than],
              )}
            >
              {changeText(change)}
            </span>
          </>
        )}
      </span>
    </td>
  )
}
