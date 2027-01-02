import type { ReactNode } from 'react'
import { MissingRates } from '@/features/wallets'
import { KeyPill } from '@/shared/commands/key-pill'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { minusOnlyAmount } from '@/shared/money/amount-text'
import { formatAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { Select } from '@/shared/ui/select'
import { useDesktop } from '@/shared/ui/use-desktop'
import { useList } from '../stores/list'
import { chooseWallet } from '../utils/add-pane-settings'
import { startSelecting } from '../utils/select-rows'
import { walletSelectId } from '../utils/wallet-select'
import { AddButton } from './add-button'
import { ScanButton } from './scan-button'

interface ListHeaderProps {
  wallets: { id: string; name: string; currency: CurrencyCode; balance: number }[]
  /** The wallet shown, or all wallets when undefined. */
  walletId: string | undefined
  searchLine: ReactNode
  isSearching: boolean
  balance: number
  currency: CurrencyCode
  missingRates: string[]
  months: { month: string; title: string }[]
  month: string
}

export function ListHeader({
  wallets,
  walletId,
  searchLine,
  isSearching,
  balance,
  currency,
  missingRates,
  months,
  month,
}: ListHeaderProps) {
  const isDesktop = useDesktop()
  return (
    // The column must not take its width from the longest name of a wallet.
    <header className="grid grid-cols-1 gap-2.5">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 grow font-semibold">
          <Select
            id={walletSelectId}
            label="Wallet shown"
            hideLabel
            value={walletId ?? ''}
            onChange={(id) => void chooseWallet(id)}
            options={[
              { value: '', label: 'All wallets' },
              ...wallets.map((wallet) => ({
                value: wallet.id,
                label: wallet.name,
                detail: minusOnlyAmount(wallet.balance, wallet.currency),
              })),
            ]}
          />
          {/* Its right corner is beside that of Add. */}
          <KeyPill command="list-wallet" place="leftCorner" />
        </div>
        {/* One block of two halves once there is a "Scan". */}
        <div className="flex *:not-first:rounded-l-none *:not-last:rounded-r-none">
          <AddButton />
          <ScanButton />
        </div>
      </div>
      {searchLine}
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
      <div className="flex flex-wrap items-center gap-1">
        <div role="group" aria-label="Month" className="relative flex grow items-center gap-1">
          {months.map((tab) => (
            <button
              key={tab.month}
              type="button"
              aria-pressed={tab.month === month}
              disabled={isSearching}
              onClick={() => useList.setState({ month: tab.month })}
              className={cn(
                'rounded-full border border-transparent px-3 py-1 text-[13px] whitespace-nowrap enabled:hover:bg-tint disabled:opacity-50 max-sm:px-2',
                'aria-pressed:border-field aria-pressed:bg-surface aria-pressed:font-semibold',
              )}
            >
              {tab.title}
            </button>
          ))}
          <span
            className={cn(
              'ml-auto flex gap-1 text-muted max-sm:hidden',
              isSearching && 'opacity-50',
            )}
          >
            <Kbd shortcut="[" />
            <Kbd shortcut="]" />
          </span>
          <KeyPill command="previous-month" place="left" />
          <KeyPill command="next-month" place="right" />
        </div>
        {!isDesktop && (
          <Button className="ml-auto" onClick={startSelecting}>
            Select
          </Button>
        )}
      </div>
    </header>
  )
}
