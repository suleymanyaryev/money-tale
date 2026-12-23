import { isBuiltInCategory } from '@/shared/category/built-in-categories'
import type { CategoryRow } from './category-tree'

/** As stored: only the built-in Transfer, Debt and Correction have no kind. */
export type StoredCategory = Omit<CategoryRow, 'kind'> & { kind: CategoryRow['kind'] | null }

/** The ones the user manages. */
export const ownCategories = (rows: StoredCategory[]) =>
  rows.filter((row): row is CategoryRow => !isBuiltInCategory(row.id))
