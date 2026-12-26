import {
  correctionCategory,
  debtCategory,
  isBuiltInCategory,
  transferCategory,
} from '@/shared/category/built-in-categories'

/** Why a built-in category cannot be given to a row, by its id. A quick line can be in Debt. */
export const untypedCategories: Partial<Record<string, string>> = {
  [transferCategory.id]: 'For a transfer, type $from > $to amount in the quick line.',
  [debtCategory.id]: 'For a debt, type /debt, a person and a signed amount in the quick line.',
  [correctionCategory.id]: 'For a correction, count the wallet on the Wallets page.',
}

export interface TypedCategory {
  id: string
  name: string
  /** What tells it from the others of its name, which is typed in place of the name. */
  path?: string
}

/**
 * A category the user gave a built-in name before the app had its own gives way to the built-in one.
 * A name that several share finds the first of them, for the reader to refuse with all their paths.
 */
export function categoryByName<T extends TypedCategory>(categories: T[], typed: string) {
  const isTyped = (text: string) => text.toLowerCase() === typed.toLowerCase()
  const named = categories.filter(({ name, path = name }) => isTyped(path))
  return (
    named.find(({ id }) => isBuiltInCategory(id)) ??
    named[0] ??
    categories.find(({ name, path }) => path !== undefined && isTyped(name))
  )
}
