import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { itemsQuery } from '@/db/items'
import { useLiveQuery } from '@/db/use-live-query'
import { onlyListed, useCommands, type Command } from '@/shared/commands/commands'
import { productDeleteKey, productMergeKey, productMoveKey } from './logic/product-keys'
import { useChosenItem } from './stores/chosen-item'
import { useFocusedProduct } from './stores/focused-product'
import { deleteWithUndo } from './utils/item-actions'
import { openMergeSelect } from './utils/open-merge-select'

/** The panes the chosen item is acted on from. */
const entryPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useItemCommands() {
  const onItemsPage = useRouterState({ select: (state) => state.location.pathname === '/items' })
  // The chosen item is not visible on other pages.
  const chosenId = useChosenItem((state) => state.chosen)
  const items = useLiveQuery(itemsQuery)
  const chosen = onItemsPage ? items?.find(({ id }) => id === chosenId) : undefined
  const hasChildren = chosen && items?.some(({ parentId }) => parentId === chosen.id)
  const hasMergeTarget = items !== undefined && items.length > 1
  const inProductRow = useFocusedProduct((state) => state.focused !== undefined)
  const usable = chosen !== undefined && !hasChildren && !inProductRow
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'merge-item',
        title: 'Merge item',
        shortcut: 'prefix m',
        group: 'Items',
        shortcutPage: '/items',
        panes: entryPanes,
        usable: usable && hasMergeTarget,
        run: () => openMergeSelect(chosen!.id),
      },
      {
        id: 'delete-item',
        title: 'Delete item',
        shortcut: 'prefix x',
        group: 'Items',
        shortcutPage: '/items',
        panes: entryPanes,
        usable,
        run: () => void deleteWithUndo(chosen!.id),
      },
      ...[productMergeKey, productDeleteKey, productMoveKey].map((key) => onlyListed(key)),
    ],
    [chosen, usable, hasMergeTarget],
  )
  useCommands(commands)
}
