import { categoryIcons, categoryIconNames } from '@/shared/category/category-icons'

export function searchIcons(search: string) {
  const wanted = search.trim().toLowerCase()
  return categoryIconNames.filter((name) =>
    [categoryIcons[name].name, ...categoryIcons[name].words].some((text) =>
      text.toLowerCase().includes(wanted),
    ),
  )
}
