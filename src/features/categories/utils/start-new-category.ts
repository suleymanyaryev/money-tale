import type { CategoryRow } from '../logic/category-tree'
import { newCategoryParent } from '../logic/parents'
import { useChosenCategory } from '../stores/chosen-category'

export function startNewCategory(categories: CategoryRow[]) {
  const { chosen, newParent } = useChosenCategory.getState()
  useChosenCategory.setState({
    chosen: 'new',
    newParent: newCategoryParent(categories, chosen, newParent),
  })
}
