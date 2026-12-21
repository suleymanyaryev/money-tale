import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'

interface LookedUpCategory {
  id: string
  name: string
  parent_id: string | null
  icon: CategoryIconName
  color: CategoryColor | null
}

export interface CategoryLook {
  name: string
  icon: CategoryIconName
  color: CategoryColor
}

/** What a transaction row shows of its category, by id. A child is shown in its parent's colour. */
export function categoryLooks(categories: LookedUpCategory[]) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  return new Map<string, CategoryLook>(
    categories.map(({ id, name, icon, color, parent_id }) => [
      id,
      { name, icon, color: (color ?? byId.get(parent_id!)?.color)! },
    ]),
  )
}
