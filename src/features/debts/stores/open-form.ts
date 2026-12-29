import { create } from 'zustand'
import type { CurrencyCode } from '@/shared/money/currencies'

export interface OpenForm {
  form: 'settle' | 'forgive'
  personId: string
  currency: CurrencyCode
}

/** The one form open under a balance. `requests` is raised each time one is asked for. */
export const useOpenForm = create<{ open: OpenForm | undefined; requests: number }>(() => ({
  open: undefined,
  requests: 0,
}))
