import type { CurrencyCode } from '@/shared/money/currencies'

type Verdict =
  | { kind: 'no printed total' | 'matches' }
  /** `amount` is above zero, as `kind` gives the direction. */
  | { kind: 'missing' | 'too much'; amount: number }

export interface TotalCheck {
  /** Every line, those in another currency too. */
  count: number
  /** Money out is above zero. Minor units of the header wallet's currency, as `amount` is. */
  paid: number
  leftOut: { currency: CurrencyCode; count: number }[]
  verdict: Verdict
}

export interface SavedReceipt {
  id: string
  shopId: string | null
  walletId: string
  /** Minor units of the wallet's currency. */
  printedTotal: number | null
  lines: { walletId: string; amount: number }[]
}

export function totalCheck(
  lines: { walletId: string; amount: number }[],
  receipt: { walletId: string; printedTotal: number | null },
  wallets: { id: string; currency: CurrencyCode }[],
): TotalCheck {
  const currencyOf = new Map(wallets.map(({ id, currency }) => [id, currency]))
  const own = currencyOf.get(receipt.walletId)
  const others = new Map<CurrencyCode, number>()
  let paid = 0
  for (const line of lines) {
    const currency = currencyOf.get(line.walletId)
    if (currency === own) {
      paid -= line.amount
    } else if (currency) {
      others.set(currency, (others.get(currency) ?? 0) + 1)
    }
  }
  return {
    count: lines.length,
    paid,
    leftOut: [...others].map(([currency, count]) => ({ currency, count })),
    verdict: verdictOf(paid, receipt.printedTotal),
  }
}

function verdictOf(paid: number, printedTotal: number | null): Verdict {
  if (printedTotal === null) {
    return { kind: 'no printed total' }
  }
  if (paid === printedTotal) {
    return { kind: 'matches' }
  }
  return paid < printedTotal
    ? { kind: 'missing', amount: printedTotal - paid }
    : { kind: 'too much', amount: paid - printedTotal }
}
