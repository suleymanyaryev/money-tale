import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useChosenCategory } from './stores/chosen-category'
import { mergeChoices } from './logic/merge-choices'
import { ownCategories } from './logic/own-categories'
import { archiveWithUndo, bringBack, deleteWithUndo } from './utils/category-actions'
import { openMergeSelect } from './utils/open-merge-select'
import { startNewCategory } from './utils/start-new-category'

/** Mounted by the app shell, so the palette and Settings list the commands on every page. */
export function useCategoryCommands() {
  const navigate = useNavigate()
  const onCategoriesPage = useRouterState({
    select: (state) => state.location.pathname === '/categories',
  })
  // The chosen category is not visible on other pages.
  const chosenId = useChosenCategory((state) => state.chosen)
  const stored = useLiveQuery(categoriesQuery)
  // Without the built-in ones, which no command is for.
  const categories = useMemo(() => stored && ownCategories(stored), [stored])
  const chosen = onCategoriesPage ? categories?.find(({ id }) => id === chosenId) : undefined
  const parentArchived = categories?.find(({ id }) => id === chosen?.parent_id)?.archived
  const hasChildren = chosen && categories?.some(({ parent_id }) => parent_id === chosen.id)
  const hasMergeTarget = chosen && categories && mergeChoices(categories, chosen.id).length > 0
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-category',
        title: 'New category',
        shortcut: 'prefix n',
        shortcutPage: '/categories',
        run: () => {
          if (!categories) {
            return
          }
          void navigate({ to: '/categories' })
          startNewCategory(categories)
          // A new form focuses its name as it opens; one already open is gone back to.
          moveToPane(2)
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
            ...(!hasChildren && hasMergeTarget
              ? [
                  {
                    id: 'merge-category',
                    title: 'Merge category',
                    run: () => openMergeSelect(chosen.id),
                  },
                ]
              : []),
            ...(hasChildren
              ? []
              : [
                  {
                    id: 'delete-category',
                    title: 'Delete category',
                    run: () => void deleteWithUndo(chosen.id),
                  },
                ]),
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
    [navigate, categories, chosen, hasChildren, hasMergeTarget, parentArchived],
  )
  useCommands(commands)
}
