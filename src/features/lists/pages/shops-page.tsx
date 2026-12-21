import { latestTransactionsOfShopQuery, saveShop, shopsUsesQuery } from '@/db/shops'
import { ListTab } from '../components/list-tab'
import { deleteShopWithUndo, mergeShopWithUndo } from '../utils/shop-actions'

export function ShopsPage() {
  return (
    <ListTab
      title="Shops"
      noun="shop"
      marker="shop:"
      usesQuery={shopsUsesQuery}
      latestQuery={latestTransactionsOfShopQuery}
      onSave={(id, { name }) => saveShop({ id, name })}
      onMerge={mergeShopWithUndo}
      onDelete={deleteShopWithUndo}
    />
  )
}
