import type { KeyboardEvent } from 'react'
import { enterRow } from '@/shared/panes/list-panes'
import type { TreeRow } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'
import { CategoryListItem } from './category-list-item'

export function CategoryList({ categories }: { categories: TreeRow[] }) {
  const chosenId = useChosenCategory((state) => state.chosen)
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = categories.some(({ id }) => id === chosenId) ? chosenId : categories[0]?.id
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = categories[index]!
    if (event.key === 'Enter') {
      event.preventDefault()
      enterRow(useChosenCategory.getState().chosen === id, () =>
        useChosenCategory.setState({ chosen: id }),
      )
      return
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const next = categories[index + step]
    if (!next) {
      return
    }
    useChosenCategory.setState({ chosen: next.id })
    document.querySelector<HTMLElement>(`#category-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {categories.map((category, index) => (
        <CategoryListItem
          key={category.id}
          category={category}
          tabbable={category.id === tabbableId}
          onKeyDown={(event) => onKeyDown(event, index)}
        />
      ))}
    </ul>
  )
}
