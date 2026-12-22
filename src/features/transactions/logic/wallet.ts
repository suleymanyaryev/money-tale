import type { CurrencyCode } from '@/shared/money/currencies'

export interface Wallet {
  id: string
  name: string
  currency: CurrencyCode
  archived?: number
}
