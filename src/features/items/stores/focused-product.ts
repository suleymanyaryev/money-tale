import { create } from 'zustand'

export const useFocusedProduct = create<{
  /** The id of the product whose row has the keyboard. Its keys are for the product then, not the item. */
  focused: string | undefined
  /**
   * The row the price history was opened from last, and the entry of the browser's history it was
   * in. Only Back to that entry starts in the row, and only once.
   */
  rowForBack: { entry: string | undefined; productId: string } | undefined
}>(() => ({
  focused: undefined,
  rowForBack: undefined,
}))
