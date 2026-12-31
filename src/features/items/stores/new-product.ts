import { create } from 'zustand'

interface NewProduct {
  /** Whether the products of the chosen item have the empty row. */
  open: boolean
  /** Raised each time it is asked for, so that it takes the focus again when it is open. */
  requests: number
}

export const useNewProduct = create<NewProduct>(() => ({ open: false, requests: 0 }))
