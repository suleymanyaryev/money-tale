import { create } from 'zustand'
import type { CategoryKind } from '../logic/category-tree'

/** The tab that is open, and the id of the category shown in the pane. Nothing is shown while undefined. */
export const useChosenCategory = create<{ tab: CategoryKind; chosen: string | undefined }>(() => ({
  tab: 'expense',
  chosen: undefined,
}))
