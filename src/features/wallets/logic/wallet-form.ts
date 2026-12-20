import type { CurrencyCode } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'

export interface WalletValues {
  name: string
  currency: CurrencyCode
  balance: string
}

export interface WalletDraft {
  name: string
  currency: CurrencyCode
  openingBalance: number
}

export type WalletFormResult =
  { ok: true; draft: WalletDraft } | { ok: false; errors: { name?: string; balance?: string } }

export function checkWalletForm({ name, currency, balance }: WalletValues): WalletFormResult {
  const amount = parseAmount(balance, currency)
  if (name.trim() && amount.ok) {
    return { ok: true, draft: { name: name.trim(), currency, openingBalance: amount.minor } }
  }
  return {
    ok: false,
    errors: {
      name: name.trim() ? undefined : 'Type a name.',
      balance: amount.ok ? undefined : amount.reason,
    },
  }
}
