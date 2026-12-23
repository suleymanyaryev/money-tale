import { isBuiltInCategory } from '@/shared/category/built-in-categories'

export interface PlacedCategory {
  id: string
  name: string
  kind: 'expense' | 'income' | null
  parent_id: string | null
}

/** The names of some categories. One that others of them have too says what tells it apart. */
export function toldApart(some: PlacedCategory[], all: PlacedCategory[]) {
  const named = Map.groupBy(some, ({ name }) => name.toLowerCase())
  return some.map((category) => {
    const { id, name } = category
    const isShared = named.get(name.toLowerCase())!.length > 1
    return { id, name: isShared ? `${name} (${placeOf(category, all)})` : name }
  })
}

function placeOf({ id, kind, parent_id: parentId }: PlacedCategory, all: PlacedCategory[]) {
  if (isBuiltInCategory(id)) {
    return 'built in'
  }
  const parent = all.find((category) => category.id === parentId)
  return parent ? `${parent.name}, ${kind}` : kind
}
