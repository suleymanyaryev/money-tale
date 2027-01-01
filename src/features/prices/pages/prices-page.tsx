import { useNavigate, useSearch } from '@tanstack/react-router'
import { itemsQuery } from '@/db/items'
import { unitsQuery } from '@/db/units'
import { useLiveQuery } from '@/db/use-live-query'
import { useMainCurrency } from '@/features/currencies'
import { goToTransaction } from '@/features/transactions'
import { useToday } from '@/shared/date/use-today'
import { GroupSwitch } from '../components/group-switch'
import { ItemGone } from '../components/item-gone'
import { NarrowPickers } from '../components/narrow-pickers'
import { PriceChartCard } from '../components/price-chart-card'
import { PricesHeading } from '../components/prices-heading'
import { PricesPane } from '../components/prices-pane'
import { PurchaseList } from '../components/purchase-list'
import { useFamilyPurchases } from '../hooks/use-family-purchases'
import { familyOf } from '../logic/item-family'
import { priceHistoryOf } from '../logic/price-history'
import { perInAddress } from '../logic/purchase-groups'
import { priceUnitText, withoutQuantityText } from '../logic/purchase-texts'
import type { PricesSearch } from '../logic/read-search'

export function PricesPage() {
  const search = useSearch({ from: '/prices' })
  const navigate = useNavigate()
  const today = useToday()
  const main = useMainCurrency()
  const units = useLiveQuery(unitsQuery)
  const items = useLiveQuery(itemsQuery)
  const family = items && familyOf(items, search.item)
  const purchases = useFamilyPurchases(family)
  if (items && !family) {
    return (
      <PricesPane>
        <ItemGone />
      </PricesPane>
    )
  }
  if (!family || !main || !units || !purchases) {
    return null
  }

  const history = priceHistoryOf(purchases, search)
  const { narrowing, choices } = history
  const per = history.groups.map((unitId) => perInAddress(unitId)).find((one) => one === search.per)
  const change = (next: Partial<PricesSearch>) =>
    void navigate({
      to: '/prices',
      search: { ...search, ...narrowing, per, ...next },
      replace: true,
    })
  return (
    <PricesPane>
      <PricesHeading itemName={family.item.name} parentName={family.parentName} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 empty:hidden">
        <NarrowPickers narrowing={narrowing} choices={choices} onChange={change} />
        <GroupSwitch history={history} units={units} onChoose={(per) => change({ per })} />
      </div>
      {history.three && (
        <PriceChartCard
          points={history.points}
          three={history.three}
          currency={main.code}
          priceUnit={priceUnitText(history.comparableUnitId, units, main.code)}
          today={today}
        />
      )}
      {history.rows.length > 0 ? (
        <PurchaseList
          history={history}
          units={units}
          currency={main.code}
          today={today}
          onOpen={(purchase) => void goToTransaction(navigate, purchase)}
        />
      ) : (
        <p className="py-10 text-center text-muted">
          {narrowing.product || narrowing.shop ? 'No purchases match' : 'No purchases yet'}
        </p>
      )}
      {history.withoutQuantity > 0 && (
        <p className="text-xs text-muted">{withoutQuantityText(history.withoutQuantity)}</p>
      )}
    </PricesPane>
  )
}
