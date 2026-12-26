import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'

interface LookedUpCategory {
  id: string
  name: string
  parent_id: string | null
  icon: CategoryIconName
  color: CategoryColor | null
  /** Set while other categories share its name. */
  path?: string
}

export interface CategoryLook {
  name: string
  /** Of a child whose name other categories share. */
  parent?: string
  icon: CategoryIconName
  color: CategoryColor
}

/** What a transaction row shows of its category, by id. A child is shown in its parent's colour. */
export function categoryLooks(categories: LookedUpCategory[]) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  return new Map<string, CategoryLook>(
    categories.map(({ id, name, icon, color, parent_id, path }) => {
      const parent = byId.get(parent_id!)
      return [
        id,
        {
          name,
          ...(path && parent && { parent: parent.name }),
          icon,
          color: (color ?? parent?.color)!,
        },
      ]
    }),
  )
}
