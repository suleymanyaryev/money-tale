import { CategoryIcon } from '@/shared/category/category-icon'
import type { TreeRow } from '../logic/category-tree'

interface CategoryPaneProps {
  category: TreeRow
  /** The name of the parent, for a child. */
  parentName?: string
}

export function CategoryPane({ category, parentName }: CategoryPaneProps) {
  const kind = category.kind === 'expense' ? 'Expense' : 'Income'

  return (
    <div className="grid max-w-md gap-3">
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <CategoryIcon icon={category.icon} color={category.color} size={40} />
        {category.name}
      </h2>
      <p className="text-muted">{parentName ? `${kind}, in ${parentName}` : kind}</p>
      {category.archived ? (
        <p className="text-muted">Archived. It keeps its name and history.</p>
      ) : null}
    </div>
  )
}
