import type { CategoryLine } from './category-lines'
import { noCategory, parentItself } from './line-look'
import type { Side } from './side-of'

export interface ChosenLook extends Pick<CategoryLine, 'name' | 'icon' | 'color'> {
  side: Side
}

interface StoredCategory extends Pick<CategoryLine, 'name' | 'icon' | 'color'> {
  id: string
  /** Null for a built-in one that no report counts. */
  kind: Side | null
  parentId: string | null
}

/** Undefined for a key that is of no category, such as of one that was deleted. */
export function chosenLook(key: string, categories: StoredCategory[]): ChosenLook | undefined {
  const side = (['expense', 'income'] as const).find((one) => noCategory(one).key === key)
  if (side) {
    return { name: noCategory(side).name, icon: null, color: null, side }
  }
  const own = categories.find(
    ({ id, name, parentId }) => !parentId && parentItself(id, name).key === key,
  )
  const category = own ?? categories.find(({ id }) => id === key)
  if (!category?.kind) {
    return undefined
  }
  const parent = categories.find(({ id }) => id === category.parentId)
  return {
    name: own ? parentItself(own.id, own.name).name : category.name,
    icon: category.icon,
    color: category.color ?? parent?.color ?? null,
    side: category.kind,
  }
}
