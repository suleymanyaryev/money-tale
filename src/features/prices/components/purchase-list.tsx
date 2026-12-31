import { useState } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import { arrowRow } from '@/shared/panes/list-panes'
import type { Unit } from '@/shared/quantity/quantity'
import type { PriceHistory } from '../logic/price-history'
import type { PricedPurchase } from '../logic/priced-purchase'
import { priceUnitText } from '../logic/purchase-texts'
import { marksOf } from '../logic/three-prices'
import { PurchaseRow } from './purchase-row'

interface PurchaseListProps {
  history: Pick<PriceHistory, 'comparableUnitId' | 'rows' | 'three'>
  units: Unit[]
  currency: CurrencyCode
  today: string
  onOpen: (purchase: PricedPurchase) => void
}

const rowId = (id: string) => `purchase-${id}`

export function PurchaseList({
  history: { comparableUnitId, rows, three },
  units,
  currency,
  today,
  onOpen,
}: PurchaseListProps) {
  // The row the keyboard was on last. The list is one Tab stop.
  const [at, setAt] = useState<string>()
  const tabbable = rows.some(({ id }) => id === at) ? at : rows[0]?.id
  const priceUnit = priceUnitText(comparableUnitId, units, currency)

  return (
    <ul
      aria-label="Purchases"
      className="border-b border-edge lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:gap-x-5"
    >
      {rows.map((purchase, index) => (
        <li
          key={purchase.id}
          className="border-t border-edge lg:col-span-full lg:grid lg:grid-cols-subgrid"
        >
          <PurchaseRow
            id={rowId(purchase.id)}
            purchase={purchase}
            marks={marksOf(purchase.id, three)}
            units={units}
            currency={currency}
            priceUnit={priceUnit}
            today={today}
            tabbable={purchase.id === tabbable}
            onFocus={() => setAt(purchase.id)}
            onKeyDown={(event) => {
              const next = arrowRow(event, rows, index)
              if (next) {
                document.querySelector<HTMLElement>(`#${CSS.escape(rowId(next.id))}`)?.focus()
              }
            }}
            onOpen={() => onOpen(purchase)}
          />
        </li>
      ))}
    </ul>
  )
}
