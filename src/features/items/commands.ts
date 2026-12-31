import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { itemsQuery } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { onlyListed, useCommands, type Command } from '@/shared/commands/commands'
import { requestMerge } from '@/shared/panes/merge-request'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useItemUses } from './hooks/use-item-uses'
import { whyNotDelete } from './logic/item-tree'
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
  const onItemsPage = useRouterState({ select: (state) => state.location.pathname === '/items' })
  // The chosen item is not visible on other pages.
  const chosenId = useChosenItem((state) => state.chosen)
  const items = useLiveQuery(itemsQuery)
  const chosen = onItemsPage ? items?.find(({ id }) => id === chosenId) : undefined
  // The pane shows an item just added before the live query has it.
  const isJustAdded = useChosenItem((state) => state.added !== undefined)
  const itemShown = chosen !== undefined || (onItemsPage && isJustAdded)
  const hasChildren = chosen && items?.some(({ parentId }) => parentId === chosen.id)
  const hasMergeTarget = items !== undefined && items.length > 1
  const inProductRow = useFocusedProduct((state) => state.focused !== undefined)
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
        usable: itemShown,
        run: startNewProduct,
      },
      ...[productMergeKey, productDeleteKey, productMoveKey].map((key) => onlyListed(key)),
    ],
    [navigate, onItemsPage, items, chosen, mergeable, hasMergeTarget, deletable, itemShown],
  )
  useCommands(commands)
}
