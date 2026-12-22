import { currencies, type CurrencyCode } from '@/shared/money/currencies'
import { editableAmount, formatAmount, parseAmount } from '@/shared/money/money'

/** Reads a number and a currency code, such as `50usd` or `50 USD`. */
export function readOriginalAmount(
  text: string,
  walletCurrency: CurrencyCode,
): { ok: true; minor: number; currency: CurrencyCode } | { ok: false; reason: string } {
  const [, number, letters] = /^(.*\d)\s*([a-z]+)$/i.exec(text) ?? []
  if (!number || !letters) {
    return { ok: false, reason: 'Type a number and its currency, such as 50usd.' }
  }
  const typed = letters.toUpperCase()
  const currency = currencies.find(({ code }) => code === typed)?.code
  if (!currency) {
    return { ok: false, reason: `No currency “${typed}”.` }
  }
  if (currency === walletCurrency) {
    return {
      ok: false,
      reason: `The original amount cannot be in ${currency}, the currency of the wallet.`,
    }
  }
  const amount = parseAmount(number, currency)
  if (!amount.ok) {
    return amount
  }
  return amount.minor > 0
    ? { ok: true, minor: amount.minor, currency }
    : { ok: false, reason: 'Type an amount above zero.' }
}

export interface OriginalAmount {
  originalAmount: number | null
  originalCurrency: CurrencyCode | null
}

/** Unsigned, for reading. Empty with no original amount. */
export const shownOriginalAmount = ({ originalAmount, originalCurrency }: OriginalAmount) =>
  originalAmount !== null && originalCurrency !== null
    ? `${formatAmount(Math.abs(originalAmount), originalCurrency)} ${originalCurrency}`
    : ''

/** For a text field: what `readOriginalAmount` reads back to the same amount. */
export const originalAmountText = ({ originalAmount, originalCurrency }: OriginalAmount) =>
  originalAmount !== null && originalCurrency !== null
    ? `${editableAmount(Math.abs(originalAmount), originalCurrency)} ${originalCurrency}`
    : ''

/** As a word of the quick line. */
export function originalAmountWord(row: OriginalAmount) {
  const text = originalAmountText(row)
  return text && `orig:${text.replace(' ', '').toLowerCase()}`
}
