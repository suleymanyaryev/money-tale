import { ArrowLeft } from 'lucide-react'
import { itemsQuery, saveItem } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { ItemList } from '../components/item-list'
import { ItemPane } from '../components/item-pane'
import { itemTree } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { deleteWithUndo, mergeWithUndo } from '../utils/item-actions'

export function ItemsPage() {
  const items = useLiveQuery(itemsQuery)
  const chosenId = useChosenItem((state) => state.chosen)
  if (!items) {
    return null
  }

  const shown = itemTree(items)
  // An item deleted in another tab is no longer chosen.
  const item = shown.find(({ id }) => id === chosenId)
  const mergeInto = (keepId: string) => {
    const kept = items.find(({ id }) => id === keepId)!
    void mergeWithUndo(item!.id, kept.id, kept.name)
  }

  return (
    <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <section
        aria-label="Items"
        className={cn(
          'overflow-auto border-edge bg-sunk p-3.5 lg:block lg:border-r',
          item && 'hidden',
        )}
      >
        <h1 className="text-xl font-bold">Items</h1>
        {shown.length === 0 ? (
          <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
            <p className="font-semibold">No items yet</p>
            <p className="mt-1 text-muted">Items are made while you type a line in Transactions.</p>
          </div>
        ) : (
          <div className="mt-3">
            <ItemList items={shown} />
          </div>
        )}
      </section>

      <section
        aria-label="Item"
        className={cn(
          'overflow-auto p-5 lg:p-8',
          !item && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {item ? (
          <>
            <Button
              className="mb-4 lg:hidden"
              onClick={() => useChosenItem.setState({ chosen: undefined })}
            >
              <ArrowLeft size={14} aria-hidden /> Items
            </Button>
            <ItemPane
              key={item.id}
              item={item}
              items={items}
              onMerge={mergeInto}
              onDelete={() => void deleteWithUndo(item.id)}
              onSave={(draft) => saveItem({ ...draft, id: item.id })}
            />
          </>
        ) : (
          'Choose an item.'
        )}
      </section>
    </div>
  )
}
