import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useMemo } from 'react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { useCommands, type Command } from '@/shared/commands/commands'
import { requestMerge } from '@/shared/panes/merge-request'
import { moveToPane, startPaneOnceShown } from '@/shared/panes/pane-moves'
import { switchDetails } from '@/shared/ui/switch-details'
import { useCategoryUses } from './hooks/use-category-uses'
import { useChosenCategory } from './stores/chosen-category'
import { categoryKinds, whyNotDelete } from './logic/category-tree'
import { mergeChoices } from './logic/merge-choices'
import { ownCategories } from './logic/own-categories'
import { archiveWithUndo, bringBack, deleteWithUndo } from './utils/category-actions'
import { showCategoryTab } from './utils/choose-category'
import { startNewCategory } from './utils/start-new-category'

function stepTab(by: 1 | -1) {
  const { tab } = useChosenCategory.getState()
  const next = categoryKinds.at((categoryKinds.indexOf(tab) + by) % categoryKinds.length)!
  startPaneOnceShown(1)
  showCategoryTab(next)
}

const chosenCategoryPanes = ['list', 'form']

/** Mounted by the app shell, so the palette and the dialog of the keys list them on every page. */
export function useCategoriesCommands() {
  const navigate = useNavigate()
  const onCategoriesPage = useRouterState({
    select: (state) => state.location.pathname === '/categories',
  })
  // The chosen category is not visible on other pages.
  const tab = useChosenCategory((state) => state.tab)
  const chosenId = useChosenCategory((state) => state.chosen)
  const stored = useLiveQuery(categoriesQuery)
  // Without the built-in ones, which no command is for.
  const categories = useMemo(() => stored && ownCategories(stored), [stored])
  const chosen = onCategoriesPage ? categories?.find(({ id }) => id === chosenId) : undefined
  const isActive = chosen !== undefined && !chosen.archived
  const parentArchived = categories?.find(({ id }) => id === chosen?.parentId)?.archived
  const hasChildren = chosen && categories?.some(({ parentId }) => parentId === chosen.id)
  const hasMergeTarget =
    chosen !== undefined && mergeChoices(categories ?? [], chosen.id).length > 0
  const uses = useCategoryUses(chosen?.id)
  const deletable = isActive && uses !== undefined && !whyNotDelete(chosen, categories!, uses)
  const hasArchived =
    onCategoriesPage && categories?.some(({ kind, archived }) => archived && kind === tab) === true
  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'new-category',
        title: 'New category',
        shortcut: 'prefix n',
        group: 'Categories',
        shortcutPage: '/categories',
        usable: categories !== undefined,
        run: () => {
          void navigate({ to: '/categories' })
          startNewCategory(categories!)
          // A new form focuses its name as it opens; one already open is gone back to.
          moveToPane(2)
        },
      },
      {
        id: 'previous-category-tab',
        title: 'Categories: previous tab',
        shortcut: 'prefix [',
        group: 'Categories',
        shortcutPage: '/categories',
        usable: onCategoriesPage,
        run: () => stepTab(-1),
      },
      {
        id: 'next-category-tab',
        title: 'Categories: next tab',
        shortcut: 'prefix ]',
        group: 'Categories',
        shortcutPage: '/categories',
        usable: onCategoriesPage,
        run: () => stepTab(1),
      },
      {
        id: 'archived-categories',
        title: 'Show or hide the archived categories',
        shortcut: 'prefix h',
        group: 'Categories',
        shortcutPage: '/categories',
        usable: hasArchived,
        run: () => switchDetails('#archived-categories'),
      },
      {
        id: 'merge-category',
        title: 'Merge category',
        shortcut: 'prefix m',
        group: 'Categories',
        shortcutPage: '/categories',
        panes: chosenCategoryPanes,
        usable: isActive && !hasChildren && hasMergeTarget,
        run: () => requestMerge(chosen!.id),
      },
      {
        id: 'archive-category',
        title: 'Archive category',
        shortcut: 'prefix a',
        group: 'Categories',
        shortcutPage: '/categories',
        panes: chosenCategoryPanes,
        usable: isActive,
        run: () => void archiveWithUndo(chosen!.id),
      },
      {
        id: 'bring-category-back',
        title: 'Bring category back',
        shortcut: 'prefix a',
        group: 'Categories',
        shortcutPage: '/categories',
        panes: chosenCategoryPanes,
        usable: Boolean(chosen?.archived) && !parentArchived,
        run: () => void bringBack(chosen!.id),
      },
      {
        id: 'delete-category',
        title: 'Delete category',
        shortcut: 'prefix x',
        group: 'Categories',
        shortcutPage: '/categories',
        panes: chosenCategoryPanes,
        usable: deletable,
        run: () => void deleteWithUndo(chosen!.id),
      },
    ],
    [
      navigate,
      onCategoriesPage,
      categories,
      chosen,
      isActive,
      hasChildren,
      hasMergeTarget,
      deletable,
      hasArchived,
      parentArchived,
    ],
  )
  useCommands(commands)
}
