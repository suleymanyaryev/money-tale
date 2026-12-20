import type { CategoryColor } from '@/shared/category/category-colors'
import type { CategoryIconName } from '@/shared/category/category-icons'
import type { CategoryKind } from './category-tree'

export interface CategoryValues {
  name: string
  /** Empty for the top level. */
  parentId: string
  kind: CategoryKind
  icon: CategoryIconName
  color: CategoryColor
}

export interface CategoryDraft extends Omit<CategoryValues, 'parentId'> {
  parentId: string | null
}

export type CategoryFormResult =
  { ok: true; draft: CategoryDraft } | { ok: false; errors: { name?: string } }

export function checkCategoryForm(values: CategoryValues): CategoryFormResult {
  const name = values.name.trim()
  return name
    ? { ok: true, draft: { ...values, name, parentId: values.parentId || null } }
    : { ok: false, errors: { name: 'Type a name.' } }
}
