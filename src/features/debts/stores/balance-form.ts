import { create } from 'zustand'
import type { CurrencyCode } from '@/shared/money/currencies'

interface BalanceForm {
  /** The one form open under a balance, and whose balance it is. */
  open: { form: 'forgive'; personId: string; currency: CurrencyCode } | undefined
  /** Raised each time a form is asked for, so that an open one takes the focus again. */
  focusRequest: number
}

export const useBalanceForm = create<BalanceForm>(() => ({ open: undefined, focusRequest: 0 }))
