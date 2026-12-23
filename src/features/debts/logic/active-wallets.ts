import type { CurrencyCode } from '@/shared/money/currencies'

export interface DebtWallet {
  id: string
  name: string
  currency: CurrencyCode
  archived: number
}

export const activeWalletsOf = (currency: CurrencyCode, wallets: DebtWallet[]) =>
  wallets.filter((wallet) => wallet.currency === currency && !wallet.archived)
