import { useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { useChosenCategory } from './stores/chosen-category'
import { openMergeSelect } from './stores/merge-select'
import { archiveWithUndo, bringBack, deleteWithUndo } from './utils/category-actions'
import { startNewCategory } from './utils/start-new-category'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useCategoryCommands() {
  const onCategoriesPage = useRouterState({
    select: (state) => state.location.pathname === '/categories',
  })
  // The chosen category is not visible on other pages.
  const chosenId = useChosenCategory((state) => state.chosen)
  const categories = useLiveQuery(categoriesQuery)
  const chosen = onCategoriesPage ? categories?.find(({ id }) => id === chosenId) : undefined
  const parentArchived = categories?.find(({ id }) => id === chosen?.parent_id)?.archived
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-category',
        title: 'New category',
        shortcut: 'n',
        shortcutPage: '/categories',
        run: () => {
          if (onCategoriesPage && categories) {
            startNewCategory(categories)
          }
        },
      },
      // Only for what can happen, so the palette never offers what cannot.
      ...(chosen && !chosen.archived
        ? [
            {
              id: 'archive-category',
              title: 'Archive category',
              run: () => void archiveWithUndo(chosen.id),
            },
            {
              id: 'merge-category',
              title: 'Merge category',
              run: () => openMergeSelect(chosen.id),
            },
            {
              id: 'delete-category',
              title: 'Delete category',
              run: () => void deleteWithUndo(chosen.id),
            },
          ]
        : []),
      ...(!parentArchived && chosen?.archived
        ? [
            {
              id: 'bring-category-back',
              title: 'Bring category back',
              run: () => void bringBack(chosen.id),
            },
          ]
        : []),
    ],
    [onCategoriesPage, categories, chosen, parentArchived],
  )
  useCommands(commands)
}
