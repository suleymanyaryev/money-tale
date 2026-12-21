import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import { enterRow } from '@/shared/panes/list-panes'
import type { ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'

export function ItemList({ items }: { items: ItemRow[] }) {
  const chosenId = useChosenItem((state) => state.chosen)
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = items.some(({ id }) => id === chosenId) ? chosenId : items[0]?.id

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = items[index]!
    if (event.key === 'Enter') {
      event.preventDefault()
      enterRow(chosenId === id, () => useChosenItem.setState({ chosen: id }))
      return
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const next = items[index + step]
    if (!next) {
      return
    }
    useChosenItem.setState({ chosen: next.id })
    document.querySelector<HTMLElement>(`#item-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {items.map(({ id, name, parentId }, index) => (
        <li key={id} className={cn(!parentId && 'border-t border-edge first:border-0')}>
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
              'flex min-h-9 w-full items-center px-3 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]',
              parentId ? 'pl-9' : 'min-h-11 font-semibold',
            )}
          >
            <span className="truncate">{name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
