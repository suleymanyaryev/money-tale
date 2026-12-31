import { create } from 'zustand'
import type { ItemRow } from '../logic/item-tree'

interface ChosenItem {
  /** The id of the item shown in the pane, or "new" for the empty form. Nothing is shown while undefined. */
  chosen: string | undefined
  /** The parent the empty form starts with. */
  newParent: string | undefined
  /** Names the empty form, also once its item has an id, so that the same form stays mounted. */
  newForm: string | undefined
  /** The item just added, until the live query has it. */
  added: ItemRow | undefined
}

export const useChosenItem = create<ChosenItem>(() => ({
  chosen: undefined,
  newParent: undefined,
  newForm: undefined,
  added: undefined,
}))
