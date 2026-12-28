import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { Named } from '@/shared/names/named'
import { leftOutText, linesText, receiptName } from '../logic/receipt-text'
import { totalCheck, type SavedReceipt } from '../logic/total-check'
import { continueReceipt } from '../utils/receipt-actions'
import { Verdict } from './verdict'

interface ClosedReceiptButtonProps {
  receipt: SavedReceipt
  shops: Named[]
  /** Every one, archived ones too, because the receipt may keep one. */
  wallets: { id: string; currency: CurrencyCode }[]
}

export function ClosedReceiptButton({ receipt, shops, wallets }: ClosedReceiptButtonProps) {
  const { currency } = wallets.find(({ id }) => id === receipt.walletId)!
  const { count, paid, leftOut, verdict } = totalCheck(receipt.lines, receipt, wallets)
  return (
    <button
      type="button"
      onClick={() => void continueReceipt(receipt.id)}
      className="flex flex-wrap items-baseline gap-x-2 rounded-ui border border-edge bg-surface px-3 py-1.5 text-left hover:bg-tint"
    >
      <b>{receiptName(receipt.shopId, shops)}</b>{' '}
      <span className="tabular-nums">
        {linesText(count)} · {formatAmount(paid, currency)}
      </span>{' '}
      {leftOut.length > 0 && <span className="text-xs text-muted">{leftOutText(leftOut)}</span>}{' '}
      <Verdict verdict={verdict} currency={currency} className="text-xs font-semibold" />
    </button>
  )
}
