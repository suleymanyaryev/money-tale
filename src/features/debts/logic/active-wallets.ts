import type { CurrencyCode } from '@/shared/money/currencies'

export interface DebtWallet {
  id: string
  name: string
  currency: CurrencyCode
  archived: number
}

export const activeWallets = (wallets: DebtWallet[], currency: CurrencyCode) =>
  wallets.filter((wallet) => !wallet.archived && wallet.currency === currency)
