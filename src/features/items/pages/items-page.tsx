import { useNavigate } from '@tanstack/react-router'
import { itemsQuery, saveItem } from '@/db/items'
import { productsUsesQuery } from '@/db/products'
import { unitsQuery } from '@/db/units'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { BackToList } from '@/shared/panes/back-to-list'
import { focusChosenRow } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { ItemList } from '../components/item-list'
import { ItemPane } from '../components/item-pane'
import { ProductsTable } from '../components/products-table'
import { useItemUses } from '../hooks/use-item-uses'
import { useItemsEntry } from '../hooks/use-items-entry'
import { itemTree } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { useFocusedProduct } from '../stores/focused-product'
import { deleteWithUndo, mergeWithUndo } from '../utils/item-actions'
import {
  deleteProductWithUndo,
  mergeProductWithUndo,
  moveProductWithUndo,
  saveProductCell,
} from '../utils/product-actions'
import { chooseItem } from '../utils/choose-item'
import { focusForm } from '../utils/focus-form'

export function ItemsPage() {
  const navigate = useNavigate()
  const items = useLiveQuery(itemsQuery)
  const products = useLiveQuery(productsUsesQuery)
  const units = useLiveQuery(unitsQuery)
  const chosenId = useChosenItem((state) => state.chosen)
  const uses = useItemUses(chosenId)
  const entry = useItemsEntry()
  const rowForBack = useFocusedProduct((state) => state.rowForBack)
  if (!items || !products || !units) {
    return null
  }

  const shown = itemTree(items)
  // An item deleted in another tab is no longer chosen.
  const item = shown.find(({ id }) => id === chosenId)
  // Another item may have been chosen since.
  const backToProduct =
    rowForBack?.entry === entry
      ? products.find(({ id, itemId }) => id === rowForBack?.productId && itemId === item?.id)?.id
      : undefined
  const mergeInto = (keepId: string) => {
    const kept = items.find(({ id }) => id === keepId)!
    void mergeWithUndo(item!.id, kept.id, kept.name)
  }

  return (
    <Panes entry={backToProduct === undefined ? 1 : 2}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          name="list"
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', item && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Items"
            className="h-full border-edge bg-sunk lg:border-r"
            contentClassName="p-3.5"
          >
            <h1 className="text-xl font-bold">Items</h1>
            {shown.length === 0 ? (
              <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
                <p className="font-semibold">No items yet</p>
                <p className="mt-1 text-muted">
                  Items are made while you type a line in Transactions.
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <ItemList items={shown} products={products} />
              </div>
            )}
          </ScrollArea>
        </Pane>

        <Pane
          number={2}
          name="form"
          usable={item !== undefined}
          start={(pane) => focusForm(pane, backToProduct)}
          className={cn('min-h-0 min-w-0', !item && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Item"
            className="h-full"
            contentClassName={cn(
              'p-5 lg:p-8',
              !item && 'grid min-h-full place-content-center text-muted',
            )}
          >
            {item ? (
              <>
                <BackToList label="Items" onClick={() => chooseItem(undefined)} />
                <ItemPane
                  key={item.id}
                  item={item}
                  items={items}
                  uses={uses}
                  onOpenPrices={() => void navigate({ to: '/prices', search: { item: item.id } })}
                  onMerge={mergeInto}
                  onDelete={() => void deleteWithUndo(item.id)}
                  onSave={(draft) => saveItem({ ...draft, id: item.id })}
                >
                  <ProductsTable
                    item={item}
                    items={items}
                    products={products}
                    units={units}
                    onSave={saveProductCell}
                    onMove={(product, to) => void moveProductWithUndo(product, to)}
                    onMerge={(product, kept) => void mergeProductWithUndo(product, kept)}
                    onDelete={(id) => void deleteProductWithUndo(id)}
                  />
                </ItemPane>
              </>
            ) : (
              'Choose an item.'
            )}
          </ScrollArea>
        </Pane>
      </div>
    </Panes>
  )
}
