import type { CurrencyCode } from '@/shared/money/currencies'
import type { Named } from '@/shared/names/named'
import { useReceipts } from '../hooks/use-receipts'
import { useEntered } from '../stores/entered'
import { ClosedReceiptButton } from './closed-receipt-button'

interface ClosedReceiptsProps {
  shops: Named[]
  wallets: { id: string; currency: CurrencyCode }[]
}

export function ClosedReceipts({ shops, wallets }: ClosedReceiptsProps) {
  const receipts = useReceipts(useEntered((state) => state.receipts))
  if (receipts.length === 0) {
    return null
  }
  return (
    <ul aria-label="Closed receipts" className="flex flex-wrap gap-2 px-5 pb-3">
      {receipts.map((receipt) => (
        <li key={receipt.id}>
          <ClosedReceiptButton receipt={receipt} shops={shops} wallets={wallets} />
        </li>
      ))}
    </ul>
  )
}
