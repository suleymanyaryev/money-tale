import { HeartHandshake } from 'lucide-react'
import { useRef } from 'react'
import type { StoredCategory } from '@/features/categories'
import { useCommandStore } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { unsignedAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import type { DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import { useBalanceForm } from '../stores/balance-form'
import { closeBalanceForm, openForgiveForm } from '../utils/balance-form'
import { ForgiveForm, type ForgiveValues } from './forgive-form'

interface BalanceLineProps {
  person: { id: string; name: string }
  balance: Balance
  wallets: DebtWallet[]
  categories: StoredCategory[]
  /** The keys act on the first balance only. */
  hasKeys: boolean
  onForgive: (values: ForgiveValues) => Promise<void>
}

export function BalanceLine({
  person: { id: personId, name },
  balance,
  wallets,
  categories,
  hasKeys,
  onForgive,
}: BalanceLineProps) {
  const { currency, debt } = balance
  const forgiveRef = useRef<HTMLButtonElement>(null)
  const armed = useCommandStore((state) => state.armed)
  const focusRequest = useBalanceForm((state) => state.focusRequest)
  const openForm = useBalanceForm(({ open }) =>
    open?.personId === personId && open.currency === currency ? open.form : undefined,
  )

  return (
    <li>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base">
          {debt > 0 ? `${name} owes you` : `You owe ${name}`}{' '}
          <b className={cn('tabular-nums', debt < 0 && 'text-danger')}>
            {unsignedAmount(debt, currency)}
          </b>
        </p>
        <Button
          ref={forgiveRef}
          aria-expanded={openForm === 'forgive'}
          className={cn(openForm === 'forgive' && 'bg-tint')}
          onClick={() => openForgiveForm(personId, currency, wallets)}
        >
          <HeartHandshake size={14} aria-hidden /> Forgive the rest{' '}
          {armed && hasKeys && <Kbd shortcut="prefix f" />}
        </Button>
      </div>
      {openForm === 'forgive' && (
        <ForgiveForm
          balance={balance}
          wallets={wallets}
          categories={categories}
          focusRequest={focusRequest}
          onForgive={onForgive}
          onCancel={() => {
            closeBalanceForm()
            forgiveRef.current?.focus()
          }}
        />
      )}
    </li>
  )
}
