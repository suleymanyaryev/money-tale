import { CategoryIcon } from '@/shared/category/category-icon'
import type { CategoryLine } from '../logic/category-lines'

interface CategoryMarkProps extends Pick<CategoryLine, 'icon' | 'color'> {
  size: number
}

/** The icon of a category, or the dashed box of the lines with none. */
export function CategoryMark({ icon, color, size }: CategoryMarkProps) {
  return icon && color ? (
    <CategoryIcon icon={icon} color={color} size={size} />
  ) : (
    <span
      aria-hidden
      className="shrink-0 rounded-lg border border-dashed border-field"
      style={{ width: size, height: size }}
    />
  )
}
