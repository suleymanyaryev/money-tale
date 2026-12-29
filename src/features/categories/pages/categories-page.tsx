import { Plus } from 'lucide-react'
import { categoriesQuery, saveCategory } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { KeyPill } from '@/shared/commands/key-pill'
import { cn } from '@/shared/lib/cn'
import { BackToList } from '@/shared/panes/back-to-list'
import { focusChosenRow, focusFirstControl } from '@/shared/panes/list-panes'
import { Pane } from '@/shared/panes/pane'
import { moveToPaneOnceShown } from '@/shared/panes/pane-moves'
import { Panes } from '@/shared/panes/panes'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { ScrollArea } from '@/shared/ui/scroll-area'
import { ArchivedCategories } from '../components/archived-categories'
import { BuiltInCategories } from '../components/built-in-categories'
import { CategoryList } from '../components/category-list'
import { CategoryPane } from '../components/category-pane'
import { CategoryTabs } from '../components/category-tabs'
import { NoCategories } from '../components/no-categories'
import { useCategoryUses } from '../hooks/use-category-uses'
import { categoryTree } from '../logic/category-tree'
import { ownCategories } from '../logic/own-categories'
import { useChosenCategory } from '../stores/chosen-category'
import {
  archiveWithUndo,
  bringBack,
  deleteWithUndo,
  mergeWithUndo,
} from '../utils/category-actions'
import { startNewCategory } from '../utils/start-new-category'
import { chooseCategory } from '../utils/choose-category'

export function CategoriesPage() {
  const stored = useLiveQuery(categoriesQuery)
  const { tab, chosen: chosenId, newParent } = useChosenCategory()
  const uses = useCategoryUses(chosenId)
  if (!stored) {
    return null
  }

  const categories = ownCategories(stored)
  const { shown, archived } = categoryTree(categories, tab)
  // A category deleted in another tab is no longer chosen.
  const category = [...shown, ...archived].find(({ id }) => id === chosenId)
  const paneShown = category || chosenId === 'new'
  const mergeInto = (keepId: string) => {
    const kept = categories.find(({ id }) => id === keepId)!
    void mergeWithUndo(category!.id, kept.id, kept.name)
  }

  return (
    <Panes entry={1}>
      <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <Pane
          number={1}
          name="list"
          start={focusChosenRow}
          className={cn('min-h-0 min-w-0', paneShown && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Categories"
            className="h-full border-edge bg-sunk lg:border-r"
            contentClassName="p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">Categories</h1>
              <Button onClick={() => startNewCategory(categories)}>
                <Plus size={14} aria-hidden /> New{' '}
                <KeyPill command="new-category" place="leftCorner" />
              </Button>
            </div>
            <CategoryTabs />
            {shown.length === 0 ? (
              <NoCategories kind={tab} />
            ) : (
              <div className="mt-3">
                <CategoryList categories={shown} />
              </div>
            )}
            {archived.length > 0 && <ArchivedCategories categories={archived} />}
            <BuiltInCategories categories={stored} />
          </ScrollArea>
        </Pane>

        <Pane
          number={2}
          name="form"
          usable={Boolean(paneShown)}
          start={focusFirstControl}
          className={cn('min-h-0 min-w-0', !paneShown && 'hidden lg:block')}
        >
          <ScrollArea
            role="region"
            aria-label="Category"
            className="h-full"
            contentClassName={cn(
              'p-5 lg:p-8',
              !paneShown && 'grid min-h-full place-content-center text-muted',
            )}
          >
            {paneShown ? (
              <>
                <BackToList label="Categories" onClick={() => chooseCategory(undefined)} />
                <CategoryPane
                  key={category?.id ?? `new-${newParent}`}
                  category={category}
                  categories={categories}
                  kind={tab}
                  parentId={newParent}
                  uses={uses}
                  onArchive={() => void archiveWithUndo(category!.id)}
                  onBringBack={() => void bringBack(category!.id)}
                  onMerge={mergeInto}
                  onDelete={() => void deleteWithUndo(category!.id)}
                  onSave={async (draft) => {
                    const saved = await saveCategory({ ...draft, id: category?.id })
                    if (saved.id !== chosenId) {
                      // The form of the new category takes the place of the empty one.
                      moveToPaneOnceShown(2)
                    }
                    useChosenCategory.setState({ chosen: saved.id, tab: saved.kind })
                  }}
                />
              </>
            ) : (
              <p>
                Choose a category, or press <Kbd shortcut="prefix n" /> to add one.
              </p>
            )}
          </ScrollArea>
        </Pane>
      </div>
    </Panes>
  )
}
