import type { ReactNode } from 'react'

export interface VariantProps {
  state: string
  /** The name of the wallet used last. */
  wallet: string
  newShop: boolean
  /** The pane as the app draws it today, for a variant that keeps it. */
  real: ReactNode
}
