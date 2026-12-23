import { create } from 'zustand'
import type { CurrencyCode } from '@/shared/money/currencies'

interface OpenForm {
  form: 'settle' | 'forgive'
  personId: string
  currency: CurrencyCode
}

/** The one form open under a balance. Asking for it again sets a new object, which takes the focus. */
export const useOpenForm = create<{ open: OpenForm | undefined }>(() => ({ open: undefined }))
