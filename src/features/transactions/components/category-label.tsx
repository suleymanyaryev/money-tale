import { CategoryIcon } from '@/shared/category/category-icon'
import type { CategoryLook } from '../logic/category-looks'

interface CategoryLabelProps {
  look: CategoryLook | undefined
  size: number
  /** Written in place of the category name, such as the item. */
  title?: string
}

/** The icon and name of a category, or an empty dashed square and "No category". */
export function CategoryLabel({ look, size, title }: CategoryLabelProps) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {look ? (
        <CategoryIcon icon={look.icon} color={look.color} size={size} />
      ) : (
        <span
          aria-hidden
          className="inline-block shrink-0 rounded-lg border border-dashed border-field"
          style={{ width: size, height: size }}
        />
      )}
      <span className={look || title ? 'truncate' : 'truncate text-caution'}>
        {title ?? look?.name ?? 'No category'}
      </span>
    </span>
  )
}
