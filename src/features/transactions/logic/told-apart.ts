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

const shortPath = ({ name, kind, parent_id: parentId }: PlacedCategory, all: PlacedCategory[]) =>
  `${all.find(({ id }) => id === parentId)?.name ?? kind}/${name}`

/**
 * The categories as they are typed. One whose name another shares gets a path: its parent, or its
 * kind when it has none. An archived or built-in category is not typed apart, so neither counts.
 */
export function withPaths<T extends PlacedCategory & { archived: number }>(
  categories: T[],
): (T & { path?: string })[] {
  const typed = categories.filter(({ id, archived }) => !archived && !isBuiltInCategory(id))
  const named = Map.groupBy(typed, ({ name }) => name.toLowerCase())
  const sharing = typed.filter(({ name }) => named.get(name.toLowerCase())!.length > 1)
  const short = new Map(sharing.map((category) => [category.id, shortPath(category, categories)]))
  const read = Map.groupBy(short.values(), (path) => path.toLowerCase())
  return categories.map((category) => {
    const path = short.get(category.id)
    if (!path) {
      return category
    }
    // A parent may be named as a kind is, or as a parent of the other kind.
    const isAlone = read.get(path.toLowerCase())!.length === 1
    return { ...category, path: isAlone || !category.parent_id ? path : `${category.kind}/${path}` }
  })
}
