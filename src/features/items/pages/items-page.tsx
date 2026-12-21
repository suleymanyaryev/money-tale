import { ArrowLeft } from 'lucide-react'
import { itemsQuery, saveItem } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { Panes } from '@/shared/panes/panes'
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
    <Panes entry={1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', item && 'hidden lg:block')}
        >
          <section
            aria-label="Items"
            className="h-full overflow-auto border-edge bg-sunk p-3.5 lg:border-r"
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
                <ItemList items={shown} />
              </div>
            )}
          </section>
        </Pane>

        <Pane
          number={2}
          usable={item !== undefined}
          start={focusFirstControl}
          className={cn('min-h-0 min-w-0', !item && 'hidden lg:block')}
        >
          <section
            aria-label="Item"
            className={cn(
              'h-full overflow-auto p-5 lg:p-8',
              !item && 'grid place-content-center text-muted',
            )}
          >
            {item ? (
              <>
                <Button
                  data-phone-back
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
        </Pane>
      </div>
    </Panes>
  )
}
