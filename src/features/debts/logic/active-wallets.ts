import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

export interface DebtWallet {
  id: string
  name: string
  currency: CurrencyCode
  archived: number
  balance: number
}

export const activeWalletsOf = (currency: CurrencyCode, wallets: DebtWallet[]) =>
  wallets.filter((wallet) => wallet.currency === currency && !wallet.archived)

export const walletOptions = (wallets: DebtWallet[]) =>
  wallets.map(({ id, name, currency, balance }) => ({
    value: id,
    label: name,
    detail: `${formatAmount(balance, currency)} ${currency}`,
  }))
