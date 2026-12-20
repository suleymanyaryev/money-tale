import { ArrowLeft, Plus } from 'lucide-react'
import { categoriesQuery, saveCategory } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { ArchivedCategories } from '../components/archived-categories'
import { CategoryList } from '../components/category-list'
import { CategoryPane } from '../components/category-pane'
import { CategoryTabs } from '../components/category-tabs'
import { NoCategories } from '../components/no-categories'
import { categoryTree } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'
import {
  archiveWithUndo,
  bringBack,
  deleteWithUndo,
  mergeWithUndo,
} from '../utils/category-actions'
import { startNewCategory } from '../utils/start-new-category'

export function CategoriesPage() {
  const categories = useLiveQuery(categoriesQuery)
  const { tab, chosen: chosenId, newParent } = useChosenCategory()
  if (!categories) {
    return null
  }

  const { shown, archived } = categoryTree(categories, tab)
  // A category deleted in another tab is no longer chosen.
  const category = [...shown, ...archived].find(({ id }) => id === chosenId)
  const parent = categories.find(({ id }) => id === category?.parent_id)
  const paneShown = category || chosenId === 'new'

  return (
    <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <section
        aria-label="Categories"
        className={cn(
          'overflow-auto border-edge bg-sunk p-3.5 lg:block lg:border-r',
          paneShown && 'hidden',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Categories</h1>
          <Button onClick={() => startNewCategory(categories)}>
            <Plus size={14} aria-hidden /> New <Kbd shortcut="n" />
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
      </section>

      <section
        aria-label="Category"
        className={cn(
          'overflow-auto p-5 lg:p-8',
          !paneShown && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {paneShown ? (
          <>
            <Button
              className="mb-4 lg:hidden"
              onClick={() => useChosenCategory.setState({ chosen: undefined })}
            >
              <ArrowLeft size={14} aria-hidden /> Categories
            </Button>
            <CategoryPane
              key={category?.id ?? `new-${newParent}`}
              category={category}
              parentName={parent?.name}
              categories={categories}
              kind={tab}
              parentId={newParent}
              onArchive={() => void archiveWithUndo(category!.id)}
              onBringBack={() => void bringBack(category!.id)}
              onMerge={(keepId) =>
                void mergeWithUndo(
                  category!.id,
                  keepId,
                  categories.find(({ id }) => id === keepId)!.name,
                )
              }
              onDelete={() => void deleteWithUndo(category!.id)}
              onSave={async (draft) => {
                const saved = await saveCategory({ ...draft, id: category?.id })
                useChosenCategory.setState({ chosen: saved.id, tab: saved.kind })
              }}
            />
          </>
        ) : (
          'Choose a category, or press N to add one.'
        )}
      </section>
    </div>
  )
}
