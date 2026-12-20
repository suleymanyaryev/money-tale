import { categoryIcons, categoryIconNames } from '@/shared/category/category-icons'

/** Icons whose name or one of whose words contains the search text. */
export function searchIcons(search: string) {
  const wanted = search.trim().toLowerCase()
  return categoryIconNames.filter((name) =>
    [name, ...categoryIcons[name].words].some((text) => text.includes(wanted)),
  )
}
