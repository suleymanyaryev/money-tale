import { CategoryIcon } from '@/shared/category/category-icon'
import { cn } from '@/shared/lib/cn'
import type { CategoryLook } from '../logic/category-looks'

interface CategoryLabelProps {
  look: CategoryLook | undefined
  size: number
  /** Written in place of the category name, such as the item. */
  title?: string
  /** Such as the quantity, after the title. */
  aside?: string
  /** A smaller second line. */
  details?: string
  /** Of all the text beside the icon. */
  textClassName?: string
}

export function CategoryLabel({
  look,
  size,
  title,
  aside,
  details,
  textClassName,
}: CategoryLabelProps) {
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
      <span className={cn('min-w-0', textClassName)}>
        <span className="flex items-baseline gap-1.5">
          <span className={cn('truncate', !look && !title && 'text-caution')}>
            {title ?? look?.name ?? 'No category'}
            {!title && look?.parent && (
              <span className="font-normal text-muted"> · {look.parent}</span>
            )}
          </span>
          {aside && (
            <span className="shrink-0 text-[13px] font-normal text-muted tabular-nums">
              {' '}
              {aside}
            </span>
          )}
        </span>
        {details && (
          <span className="block truncate text-[13px] font-normal text-muted">{details}</span>
        )}
      </span>
    </span>
  )
}
