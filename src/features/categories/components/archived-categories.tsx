import type { TreeRow } from '../logic/category-tree'
import { CategoryList } from './category-list'

export function ArchivedCategories({ categories }: { categories: TreeRow[] }) {
  return (
    <details className="mt-4">
      <summary className="cursor-pointer text-muted">Archived ({categories.length})</summary>
      <div className="mt-2">
        <CategoryList categories={categories} />
      </div>
    </details>
  )
}
