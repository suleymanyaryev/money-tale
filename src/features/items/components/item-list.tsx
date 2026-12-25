import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { arrowRow, enterRow } from '@/shared/panes/list-panes'
import type { ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { ProductCount } from './product-count'

interface ItemListProps {
  items: ItemRow[]
  products: { itemId: string }[]
}

export function ItemList({ items, products }: ItemListProps) {
  const chosenId = useChosenItem((state) => state.chosen)
  const productsOf = (id: string) => products.filter(({ itemId }) => itemId === id).length
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = items.some(({ id }) => id === chosenId) ? chosenId : items[0]?.id

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = items[index]!
    if (event.key === 'Enter') {
      enterRow(event, chosenId === id, () => useChosenItem.setState({ chosen: id }))
      return
    }
    const next = arrowRow(event, items, index)
    if (!next) {
      return
    }

    useChosenItem.setState({ chosen: next.id })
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
          <button
            id={`item-${id}`}
            type="button"
            aria-pressed={chosenId === id}
            tabIndex={id === tabbableId ? 0 : -1}
            onClick={(event) => {
              // Safari does not focus a button when it is clicked, and the arrows need the focus.
              event.currentTarget.focus()
              useChosenItem.setState({ chosen: id })
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'flex min-h-9 w-full items-center rounded-[inherit] px-3 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
              parentId ? 'pl-9' : 'min-h-11 font-semibold',
            )}
          >
            <span className="flex-1 truncate">{name}</span>
            <ProductCount count={productsOf(id)} />
          </button>
        </li>
      ))}
    </ul>
  )
}
