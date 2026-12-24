import { KeyPill } from '@/shared/commands/key-pill'
import type { TreeRow } from '../logic/category-tree'
import { CategoryList } from './category-list'

export function ArchivedCategories({ categories }: { categories: TreeRow[] }) {
  return (
    <details id="archived-categories" className="mt-4">
      <summary className="cursor-pointer text-muted">
        <span className="relative">
          Archived ({categories.length}) <KeyPill command="archived-categories" />
        </span>
      </summary>
      <div className="mt-2">
        <CategoryList categories={categories} />
      </div>
    </details>
  )
}
