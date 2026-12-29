import type { CategoryKind } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'

/** The id of a category, or nothing. */
export const chooseCategory = (id: string | undefined) => useChosenCategory.setState({ chosen: id })

/** A tab starts with nothing chosen. */
export const showCategoryTab = (tab: CategoryKind) =>
  useChosenCategory.setState({ tab, chosen: undefined })
