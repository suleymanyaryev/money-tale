import type { KeyboardEvent } from 'react'
import { CategoryIcon } from '@/shared/category/category-icon'
import { cn } from '@/shared/lib/cn'
import { ListRow } from '@/shared/panes/list-row'
import type { TreeRow } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'
import { chooseCategory } from '../utils/choose-category'

interface CategoryListItemProps {
  category: TreeRow
  tabbable: boolean
  onKeyDown: (event: KeyboardEvent) => void
}

export function CategoryListItem({
  category: { id, name, icon, color, parentId },
  tabbable,
  onKeyDown,
}: CategoryListItemProps) {
  const chosen = useChosenCategory((state) => state.chosen === id)

  return (
    <li
      className={cn(
        'first:rounded-t-[inherit] last:rounded-b-[inherit]',
        !parentId && 'border-t border-edge first:border-0',
      )}
    >
      <ListRow
        id={`category-${id}`}
        chosen={chosen}
        tabbable={tabbable}
        onChoose={() => chooseCategory(id)}
        onKeyDown={onKeyDown}
        className={cn('min-h-9 gap-2.5 px-3', parentId ? 'pl-9' : 'min-h-11 font-semibold')}
      >
        <CategoryIcon icon={icon} color={color} size={parentId ? 22 : 28} />
        <span className="truncate">{name}</span>
      </ListRow>
    </li>
  )
}
