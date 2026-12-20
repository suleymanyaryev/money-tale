import { categoryIcons, type CategoryIconName } from './category-icons'
import type { CategoryColor } from './category-colors'

interface CategoryIconProps {
  icon: CategoryIconName
  color: CategoryColor
  /** Side of the square, in pixels. */
  size?: number
}

export function CategoryIcon({ icon, color, size = 28 }: CategoryIconProps) {
  const Icon = categoryIcons[icon].icon
  return (
    <span
      className="inline-grid shrink-0 place-content-center rounded-lg"
      style={{
        width: size,
        height: size,
        background: `var(--color-cat-${color})`,
        color: 'var(--color-cat-on)',
      }}
    >
      <Icon size={size * 0.58} aria-hidden />
    </span>
  )
}
