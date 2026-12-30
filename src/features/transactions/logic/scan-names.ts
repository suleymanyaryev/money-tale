import type { Named } from '@/shared/names/named'
import { untypedCategories } from './category-by-name'
import { withPaths, type PlacedCategory } from './told-apart'

interface Lists {
  items: Named[]
  products: Named[]
  categories: (PlacedCategory & { archived: number })[]
  shops: Named[]
}

const namesOf = (list: Named[]) => list.map(({ name }) => name)

/** What the reader may name, each as it is typed in a cell. */
export const scanNames = ({ items, products, categories, shops }: Lists) => ({
  items: namesOf(items),
  products: namesOf(products),
  categories: withPaths(categories)
    .filter(({ id, archived }) => !archived && untypedCategories[id] === undefined)
    .map(({ name, path = name }) => path),
  shops: namesOf(shops),
})
