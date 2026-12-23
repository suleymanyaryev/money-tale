import {
  correctionCategory,
  debtCategory,
  isBuiltInCategory,
  transferCategory,
} from '@/shared/category/built-in-categories'

/** Why a built-in category cannot be typed, by its id. */
export const untypedCategories: Partial<Record<string, string>> = {
  [transferCategory.id]: 'For a transfer, type $from > $to amount in the quick line.',
  [debtCategory.id]: 'Debt transactions cannot be entered yet.',
  [correctionCategory.id]: 'For a correction, count the wallet on the Wallets page.',
}

/** A category the user gave a built-in name before the app had its own gives way to the built-in one. */
export function categoryByName<T extends { id: string; name: string }>(
  categories: T[],
  typed: string,
) {
  const named = categories.filter(({ name }) => name.toLowerCase() === typed.toLowerCase())
  return named.find(({ id }) => isBuiltInCategory(id)) ?? named[0]
}
