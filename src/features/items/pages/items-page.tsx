import { useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useEffect } from 'react'
import { itemsQuery, saveItem } from '@/db/items'
import { productsUsesQuery } from '@/db/products'
import { unitsQuery } from '@/db/units'
import { useLiveQuery } from '@/db/use-live-query'
import { KeyPill } from '@/shared/commands/key-pill'
import { cn } from '@/shared/lib/cn'
import { BackToList } from '@/shared/panes/back-to-list'
import { focusChosenRow } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { ItemList } from '../components/item-list'
import { ItemPane } from '../components/item-pane'
import { ProductsTable } from '../components/products-table'
import { useItemUses } from '../hooks/use-item-uses'
import { useItemsEntry } from '../hooks/use-items-entry'
import { itemTree, shownItem } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { useFocusedProduct } from '../stores/focused-product'
import { addNewItem } from '../utils/add-new-item'
import { deleteWithUndo, mergeWithUndo } from '../utils/item-actions'
import { closeNewProduct } from '../utils/new-product'
import {
  createProduct,
  deleteProductWithUndo,
  mergeProductWithUndo,
  moveProductWithUndo,
  saveProductCell,
} from '../utils/product-actions'
import { chooseItem } from '../utils/choose-item'
import { startNewItem } from '../utils/start-new-item'
import { focusForm } from '../utils/focus-form'

export function ItemsPage() {
  const navigate = useNavigate()
  const items = useLiveQuery(itemsQuery)
  const products = useLiveQuery(productsUsesQuery)
  const units = useLiveQuery(unitsQuery)
  const { chosen: chosenId, newParent, newForm, added } = useChosenItem()
  const uses = useItemUses(chosenId)
  const entry = useItemsEntry()
  const rowForBack = useFocusedProduct((state) => state.rowForBack)
  const addedIsStored = added !== undefined && items?.some(({ id }) => id === added.id) === true
  useEffect(() => {
    if (addedIsStored) {
      useChosenItem.setState({ added: undefined })
    }
  }, [addedIsStored])
  // What was typed goes with the page, so its row does too.
  useEffect(() => closeNewProduct, [])
  if (!items || !products || !units) {
    return null
  }

  const tree = itemTree(items)
  const shown = shownItem(items, chosenId, added?.id)
  const item = shown === 'new' ? undefined : shown
  const paneShown = shown !== undefined
  // Another item may have been chosen since.
  const backToProduct =
    rowForBack?.entry === entry
      ? products.find(({ id, itemId }) => id === rowForBack?.productId && itemId === item?.id)?.id
      : undefined
  const mergeInto = (keepId: string) => {
    const kept = items.find(({ id }) => id === keepId)!
    void mergeWithUndo(chosenId!, kept.id, kept.name)
  }

  return (
    // The empty form is where a new item is typed, also when its command opened the page.
    <Panes entry={shown === 'new' || backToProduct !== undefined ? 2 : 1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          name="list"
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', paneShown && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Items"
            className="h-full border-edge bg-sunk lg:border-r"
            contentClassName="p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">Items</h1>
              <Button onClick={() => startNewItem(items)}>
                <Plus size={14} aria-hidden /> New <KeyPill command="new-item" place="leftCorner" />
              </Button>
            </div>
            {tree.length === 0 ? (
              <p className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center text-muted">
                No items yet. Add one with New, or type a line in Transactions.
              </p>
            ) : (
              <div className="mt-3">
                <ItemList items={tree} products={products} />
              </div>
            )}
          </ScrollArea>
        </Pane>

        <Pane
          number={2}
          name="form"
          usable={paneShown}
          start={(pane) => focusForm(pane, backToProduct)}
          className={cn('min-h-0 min-w-0', !paneShown && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Item"
            className="h-full"
            contentClassName={cn(
              'p-5 lg:p-8',
              !paneShown && 'grid min-h-full place-content-center text-muted',
            )}
          >
            {paneShown ? (
              <>
                <BackToList label="Items" onClick={() => chooseItem(undefined)} />
                <ItemPane
                  key={newForm ?? item?.id}
                  item={item}
                  newParent={newParent}
                  items={items}
                  uses={uses}
                  onOpenPrices={() => void navigate({ to: '/prices', search: { item: item!.id } })}
                  onMerge={mergeInto}
                  onDelete={() => void deleteWithUndo(chosenId!)}
                  onSave={async (draft) => {
                    // An item just added has its id before the list has it, and is not added again.
                    await (chosenId === 'new'
                      ? addNewItem(draft)
                      : saveItem({ ...draft, id: chosenId }))
                  }}
                >
                  {item && (
                    <ProductsTable
                      item={item}
                      items={items}
                      products={products}
                      units={units}
                      onAdd={(name) => createProduct(name, item.id)}
                      onSave={saveProductCell}
                      onMove={(product, to) => void moveProductWithUndo(product, to)}
                      onMerge={(product, kept) => void mergeProductWithUndo(product, kept)}
                      onDelete={(id) => void deleteProductWithUndo(id)}
                    />
                  )}
                </ItemPane>
              </>
            ) : (
              <p>
                Choose an item, or press <Kbd shortcut="prefix n" /> to add one.
              </p>
            )}
          </ScrollArea>
        </Pane>
      </div>
    </Panes>
  )
}
