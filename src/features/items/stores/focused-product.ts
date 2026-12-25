import { create } from 'zustand'

/** The id of the product whose row has the keyboard. Its keys are for the product then, not the item. */
export const useFocusedProduct = create<{ focused: string | undefined }>(() => ({
  focused: undefined,
}))
