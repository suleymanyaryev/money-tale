import { CategoryIcon } from '@/shared/category/category-icon'
import type { TreeRow } from '../logic/category-tree'
import { CategoryForm, type CategoryFormProps } from './category-form'

interface CategoryPaneProps extends CategoryFormProps {
  /** The name of the parent, for a child. */
  parentName?: string
}

/** Give it a new `key` for each category, so that the fields start again. */
export function CategoryPane({ parentName, ...formProps }: CategoryPaneProps) {
  const { category } = formProps
  return category?.archived ? (
    <ArchivedCategory category={category} parentName={parentName} />
  ) : (
    <CategoryForm {...formProps} />
  )
}

function ArchivedCategory({ category, parentName }: { category: TreeRow; parentName?: string }) {
  const kind = category.kind === 'expense' ? 'Expense' : 'Income'

  return (
    <div className="grid max-w-md gap-3">
      <h2 className="flex items-center gap-3 text-lg font-bold">
        <CategoryIcon icon={category.icon} color={category.color} size={40} />
        {category.name}
      </h2>
      <p className="text-muted">{parentName ? `${kind}, in ${parentName}` : kind}</p>
      <p className="text-muted">Archived. It keeps its name and history.</p>
    </div>
  )
}
