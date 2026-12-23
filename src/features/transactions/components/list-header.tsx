import { Plus } from 'lucide-react'
import { MissingRates } from '@/features/wallets'
import { useCommandStore } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useList } from '../stores/list'
import { openAdd } from '../utils/open-add'

interface ListHeaderProps {
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number }[]
  /** The wallet the list shows, or all wallets when undefined. */
  walletId: string | undefined
  balance: number
  currency: CurrencyCode
  missingRates: string[]
  months: { month: string; title: string }[]
  month: string
}

export function ListHeader({
  wallets,
  walletId,
  balance,
  currency,
  missingRates,
  months,
  month,
}: ListHeaderProps) {
  const armed = useCommandStore((state) => state.armed)
  return (
    <header className="grid gap-2.5 px-3.5">
      <div className="flex items-center gap-2">
        <select
          aria-label="Wallet shown"
          value={walletId ?? ''}
          onChange={(event) => useList.setState({ walletId: event.target.value || undefined })}
          className="min-h-11 min-w-0 rounded-ui border border-field bg-surface px-2 font-semibold lg:min-h-9"
        >
          <option value="">All wallets</option>
          {wallets.map((wallet) => (
            <option key={wallet.id} value={wallet.id}>
              {wallet.name} · {formatAmount(wallet.balance, wallet.currency)} {wallet.currency}
            </option>
          ))}
        </select>
        <Button primary className="ml-auto" onClick={openAdd}>
          <Plus size={14} aria-hidden /> Add {armed && <Kbd shortcut="prefix n" />}
        </Button>
      </div>
      <div>
        <p aria-label="Balance shown" className="text-2xl leading-tight font-bold tabular-nums">
          {formatAmount(balance, currency)}{' '}
          <span className="text-base font-semibold text-muted">{currency}</span>
        </p>
        <p className="text-xs text-muted">
          {walletId ? 'Balance of this wallet' : 'All wallets, at today’s rates'}
        </p>
        {missingRates.length > 0 && <MissingRates currencies={missingRates} />}
      </div>
      <div role="group" aria-label="Month" className="flex items-center gap-1">
        {months.map((tab) => (
          <button
            key={tab.month}
            type="button"
            aria-pressed={tab.month === month}
            onClick={() => useList.setState({ month: tab.month })}
            className={cn(
              'rounded-full border border-transparent px-3 py-1 text-[13px] whitespace-nowrap hover:bg-tint max-sm:px-2',
              'aria-pressed:border-field aria-pressed:bg-surface aria-pressed:font-semibold',
            )}
          >
            {tab.title}
          </button>
        ))}
        <span className="ml-auto flex gap-1 text-muted max-sm:hidden">
          <Kbd shortcut="[" />
          <Kbd shortcut="]" />
        </span>
      </div>
    </header>
  )
}
