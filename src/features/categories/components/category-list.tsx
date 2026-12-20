import type { KeyboardEvent } from 'react'
import type { TreeRow } from '../logic/category-tree'
import { useChosenCategory } from '../stores/chosen-category'
import { focusCategory } from '../utils/focus-category'
import { CategoryRow } from './category-row'

export function CategoryList({ categories }: { categories: TreeRow[] }) {
  const onKeyDown = (event: KeyboardEvent, index: number) => {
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
    focusCategory(next.id)
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {categories.map((category, index) => (
        <CategoryRow
          key={category.id}
          category={category}
          onKeyDown={(event) => onKeyDown(event, index)}
        />
      ))}
    </ul>
  )
}
