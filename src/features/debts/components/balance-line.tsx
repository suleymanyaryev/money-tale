import { HandCoins } from 'lucide-react'
import { useRef } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { cn } from '@/shared/lib/cn'
import { unsignedAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { activeWalletsOf, type DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import type { SettleDraft } from '../logic/settle-form'
import { useOpenForm } from '../stores/open-form'
import { openSettle } from '../utils/open-settle'
import { SettleForm } from './settle-form'

interface BalanceLineProps {
  person: { id: string; name: string }
  balance: Balance
  wallets: DebtWallet[]
  /** The keys act on this balance. */
  hasKeys: boolean
  onSettle: (draft: SettleDraft) => Promise<void>
}

export function BalanceLine({ person, balance, wallets, hasKeys, onSettle }: BalanceLineProps) {
  const { currency, debt } = balance
  const armed = useCommandStore((state) => state.armed)
  const openForm = useOpenForm(({ open }) =>
    open?.personId === person.id && open.currency === currency ? open.form : undefined,
  )
  const settleRef = useRef<HTMLButtonElement>(null)

  return (
    <li>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="mr-auto text-base">
          {debt > 0 ? `${person.name} owes you` : `You owe ${person.name}`}{' '}
          <b className={cn('tabular-nums', debt < 0 && 'text-danger')}>
            {unsignedAmount(debt, currency)}
          </b>
        </p>
        <Button
          ref={settleRef}
          primary={!openForm}
          onClick={() => openSettle(person.id, balance, wallets)}
        >
          <HandCoins size={14} aria-hidden /> Settle{' '}
          {armed && hasKeys && <Kbd shortcut="prefix p" />}
        </Button>
      </div>
      {openForm === 'settle' && (
        <SettleForm
          name={person.name}
          balance={balance}
          wallets={activeWalletsOf(currency, wallets)}
          onSettle={onSettle}
          onCancel={() => {
            useOpenForm.setState({ open: undefined })
            settleRef.current?.focus()
          }}
        />
      )}
    </li>
  )
}
