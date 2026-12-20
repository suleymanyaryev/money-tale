import { create } from 'zustand'
import type { CategoryKind } from '../logic/category-tree'

interface ChosenCategory {
  tab: CategoryKind
  /** The id of the category shown in the pane, or "new" for the empty form. Nothing is shown while undefined. */
  chosen: string | undefined
  /** The group the empty form starts in. */
  newParent: string | undefined
}

export const useChosenCategory = create<ChosenCategory>(() => ({
  tab: 'expense',
  chosen: undefined,
  newParent: undefined,
}))
