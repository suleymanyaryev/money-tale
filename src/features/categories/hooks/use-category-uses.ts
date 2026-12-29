import { categoryUsesQuery } from '@/db/categories'
import { useLiveAnswer } from '@/db/use-live-query'

/** Undefined until the database has answered for this category. */
export function useCategoryUses(categoryId: string | undefined) {
  const query = categoryId === undefined ? undefined : categoryUsesQuery(categoryId)
  const { rows, isCurrent } = useLiveAnswer(query)
  // The last category's row stays until then.
  return isCurrent ? rows?.[0] : undefined
}
