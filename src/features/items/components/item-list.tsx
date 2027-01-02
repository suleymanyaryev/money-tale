import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { arrowRow, enterRow } from '@/shared/panes/list-panes'
import { ListRow } from '@/shared/panes/list-row'
import type { ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { ProductCount } from './product-count'
import { chooseItem } from '../utils/choose-item'

interface ItemListProps {
  items: ItemRow[]
  products: { itemId: string }[]
}

export function ItemList({ items, products }: ItemListProps) {
  const chosenId = useChosenItem((state) => state.chosen)
  const productCount = (id: string) => products.filter(({ itemId }) => itemId === id).length
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = items.some(({ id }) => id === chosenId) ? chosenId : items[0]?.id

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = items[index]!
    if (event.key === 'Enter') {
      enterRow(event, chosenId === id, () => chooseItem(id))
      return
    }
    const next = arrowRow(event, items, index)
    if (!next) {
      return
    }

    chooseItem(next.id)
    document.querySelector<HTMLElement>(`#item-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {items.map(({ id, name, parentId }, index) => (
        <li
          key={id}
          className={cn(
            'first:rounded-t-[inherit] last:rounded-b-[inherit]',
            !parentId && 'border-t border-edge first:border-0',
          )}
        >
          <ListRow
            id={`item-${id}`}
            chosen={chosenId === id}
            tabbable={id === tabbableId}
            onChoose={() => chooseItem(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn('min-h-9 px-3', parentId ? 'pl-9' : 'min-h-11 font-semibold')}
          >
            <span className="flex-1 truncate">{name}</span>
            <ProductCount count={productCount(id)} />
          </ListRow>
        </li>
      ))}
    </ul>
  )
}
