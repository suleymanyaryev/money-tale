import type { KeyboardEvent } from 'react'
import { arrowRow, enterRow } from '@/shared/panes/list-panes'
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
      enterRow(event, useChosenCategory.getState().chosen === id, () =>
        useChosenCategory.setState({ chosen: id }),
      )
      return
    }
    const next = arrowRow(event, categories, index)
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
