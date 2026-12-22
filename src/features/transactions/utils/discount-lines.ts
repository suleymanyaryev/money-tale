import { discountReceipt, undoDiscount } from '@/db/receipts'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { spreadDiscount, type Discount } from '../logic/discount-spread'
import { linesText } from '../logic/receipt-text'

const sumOf = (lines: { amount: number }[]) =>
  lines.reduce((total, { amount }) => total + amount, 0)

export async function discountLines(discount: Discount, currency: CurrencyCode) {
  const done = await discountReceipt((lines) => {
    const spread = spreadDiscount(lines, discount)
    if (!spread.ok) {
      throw new IntegrityError(spread.reason)
    }
    return spread.lines
  })
  const { before, after } = done
  const off = discount.percent
    ? `${discount.percent} %`
    : `${formatAmount(sumOf(after) - sumOf(before), currency)} ${currency}`
  showMessage(`${off} off ${linesText(after.length)}.`, () => undo(() => undoDiscount(done)))
}
