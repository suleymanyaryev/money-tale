import { isBuiltInCategory } from '@/shared/category/built-in-categories'

export const transferHelp = 'For a transfer, type $from > $to amount in the quick line.'

/** A category the user named Commission before the app had its own gives way to the built-in one. */
export function categoryByName<T extends { id: string; name: string }>(
  categories: T[],
  typed: string,
) {
  const named = categories.filter(({ name }) => name.toLowerCase() === typed.toLowerCase())
  return named.find(({ id }) => isBuiltInCategory(id)) ?? named[0]
}
