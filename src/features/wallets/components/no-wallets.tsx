import { Kbd } from '@/shared/ui/kbd'

export function NoWallets() {
  return (
    <div className="mt-3 rounded-xl border border-edge bg-surface px-4 py-10 text-center">
      <p className="font-semibold">No wallets yet</p>
      <p className="mt-1 text-muted">
        Press <Kbd shortcut="prefix n" /> to add cash, a card or an envelope.
      </p>
    </div>
  )
}
