import type { KeyboardEvent } from 'react'
import { CategoryIcon } from '@/shared/category/category-icon'
import { cn } from '@/shared/lib/cn'
import type { TreeRow } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'

interface CategoryListItemProps {
  category: TreeRow
  tabbable: boolean
  onKeyDown: (event: KeyboardEvent) => void
}

export function CategoryListItem({
  category: { id, name, icon, color, parent_id },
  tabbable,
  onKeyDown,
}: CategoryListItemProps) {
  const chosen = useChosenCategory((state) => state.chosen === id)

  return (
    <li
      className={cn(
        'first:rounded-t-[inherit] last:rounded-b-[inherit]',
        !parent_id && 'border-t border-edge first:border-0',
      )}
    >
      <button
        id={`category-${id}`}
        type="button"
        aria-pressed={chosen}
        tabIndex={tabbable ? 0 : -1}
        onClick={(event) => {
          // Safari does not focus a button when it is clicked, and the arrows need the focus.
          event.currentTarget.focus()
          useChosenCategory.setState({ chosen: id })
        }}
        onKeyDown={onKeyDown}
        className={cn(
          'flex min-h-9 w-full items-center gap-2.5 rounded-[inherit] px-3 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
          parent_id ? 'pl-9' : 'min-h-11 font-semibold',
        )}
      >
        <CategoryIcon icon={icon} color={color} size={parent_id ? 22 : 28} />
        <span className="truncate">{name}</span>
      </button>
    </li>
  )
}
