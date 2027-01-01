import { useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { itemsQuery } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { onlyListed, useCommands, useCommandStore, type Command } from '@/shared/commands/commands'
import { requestMerge } from '@/shared/panes/merge-request'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useItemUses } from './hooks/use-item-uses'
import { useItemsEntry } from './hooks/use-items-entry'
import { shownItem, whyNotDelete } from './logic/item-tree'
import { productDeleteKey, productMergeKey, productMoveKey } from './logic/product-keys'
import { useChosenItem } from './stores/chosen-item'
import { useFocusedProduct } from './stores/focused-product'
import { deleteWithUndo } from './utils/item-actions'
import { startNewProduct } from './utils/new-product'
import { startNewItem } from './utils/start-new-item'

const chosenItemPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useItemsCommands() {
  const navigate = useNavigate()
  const entry = useItemsEntry()
  const onItemsPage = entry !== undefined
  // The chosen item is not visible on other pages.
  const chosenId = useChosenItem((state) => state.chosen)
  const items = useLiveQuery(itemsQuery)
  const addedId = useChosenItem((state) => state.added?.id)
  const shown = onItemsPage ? shownItem(items ?? [], chosenId, addedId) : undefined
  const chosen = shown === 'new' ? undefined : shown
  const hasChildren = chosen && items?.some(({ parentId }) => parentId === chosen.id)
  const hasMergeTarget = items !== undefined && items.length > 1
  const productId = useFocusedProduct((state) => state.focused)
  const inProductRow = productId !== undefined
  // The palette takes the keyboard from the row, and the command is still for its product.
  const paletteOpen = useCommandStore((state) => state.paletteOpen)
  const [pricesOf, setPricesOf] = useState(productId)
  if (!paletteOpen && pricesOf !== productId) {
    setPricesOf(productId)
  }
  const uses = useItemUses(chosen?.id)
  const mergeable = chosen !== undefined && !hasChildren && !inProductRow
  const deletable =
    chosen !== undefined &&
    !inProductRow &&
    uses !== undefined &&
    !whyNotDelete(chosen, items!, uses)
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-item',
        title: 'New item',
        shortcut: 'prefix n',
        group: 'Items',
        shortcutPage: '/items',
        run: () => {
          // The items load with the app, so they are there before a key can be pressed.
          startNewItem(items ?? [])
          if (onItemsPage) {
            // A new form focuses its name as it opens; one already open is gone back to.
            moveToPane(2)
          } else {
            // The page starts in the empty form.
            void navigate({ to: '/items' })
          }
        },
      },
      {
        id: 'item-prices',
        title: 'Price history',
        shortcut: 'prefix h',
        group: 'Items',
        shortcutPage: '/items',
        usable: chosen !== undefined,
        run: () => {
          useFocusedProduct.setState({
            rowForBack: pricesOf ? { entry, productId: pricesOf } : undefined,
          })
          void navigate({ to: '/prices', search: { item: chosen!.id, product: pricesOf } })
        },
      },
      {
        id: 'merge-item',
        title: 'Merge item',
        shortcut: 'prefix m',
        group: 'Items',
        shortcutPage: '/items',
        panes: chosenItemPanes,
        usable: mergeable && hasMergeTarget,
        run: () => requestMerge(chosen!.id),
      },
      {
        id: 'delete-item',
        title: 'Delete item',
        shortcut: 'prefix x',
        group: 'Items',
        shortcutPage: '/items',
        panes: chosenItemPanes,
        usable: deletable,
        run: () => void deleteWithUndo(chosen!.id),
      },
      {
        id: 'new-product',
        title: 'New product',
        shortcut: 'prefix p',
        group: 'Items',
        shortcutPage: '/items',
        panes: chosenItemPanes,
        usable: chosen !== undefined,
        run: startNewProduct,
      },
      ...[productMergeKey, productDeleteKey, productMoveKey].map((key) => onlyListed(key)),
    ],
    [navigate, entry, onItemsPage, items, chosen, pricesOf, mergeable, hasMergeTarget, deletable],
  )
  useCommands(commands)
}
