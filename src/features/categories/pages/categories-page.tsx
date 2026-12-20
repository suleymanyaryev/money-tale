import { ArrowLeft } from 'lucide-react'
import { categoriesQuery } from '@/db/categories'
import { useLiveQuery } from '@/db/use-live-query'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/button'
import { ArchivedCategories } from '../components/archived-categories'
import { CategoryList } from '../components/category-list'
import { CategoryPane } from '../components/category-pane'
import { CategoryTabs } from '../components/category-tabs'
import { NoCategories } from '../components/no-categories'
import { categoryTree } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'

export function CategoriesPage() {
  const categories = useLiveQuery(categoriesQuery)
  const { tab, chosen: chosenId } = useChosenCategory()
  if (!categories) {
    return null
  }

  const { shown, archived } = categoryTree(categories, tab)
  // A category deleted in another tab is no longer chosen.
  const chosen = [...shown, ...archived].find(({ id }) => id === chosenId)
  const parent = categories.find(({ id }) => id === chosen?.parent_id)

  return (
    <div className="grid h-full lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
      <section
        aria-label="Categories"
        className={cn(
          'overflow-auto border-edge bg-sunk p-3.5 lg:block lg:border-r',
          chosen && 'hidden',
        )}
      >
        <h1 className="text-xl font-bold">Categories</h1>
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
          !chosen && 'hidden place-content-center text-muted lg:grid',
        )}
      >
        {chosen ? (
          <>
            <Button
              className="mb-4 lg:hidden"
              onClick={() => useChosenCategory.setState({ chosen: undefined })}
            >
              <ArrowLeft size={14} aria-hidden /> Categories
            </Button>
            <CategoryPane category={chosen} parentName={parent?.name} />
          </>
        ) : (
          'Choose a category, or press N to add one.'
        )}
      </section>
    </div>
  )
}
