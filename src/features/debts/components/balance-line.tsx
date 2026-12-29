import { HandCoins, HeartHandshake } from 'lucide-react'
import { useRef } from 'react'
import type { StoredCategory } from '@/features/categories'
import { KeyPill } from '@/shared/commands/key-pill'
import { cn } from '@/shared/lib/cn'
import { unsignedAmount } from '@/shared/money/amount-text'
import { Button } from '@/shared/ui/button'
import type { Named } from '@/shared/names/named'
import { activeWalletsOf, type DebtWallet } from '../logic/active-wallets'
import type { Balance } from '../logic/balance-words'
import type { ForgiveValues } from '../logic/forgive-form'
import type { SettleDraft } from '../logic/settle-form'
import { useOpenForm } from '../stores/open-form'
import { openForgive } from '../utils/open-forgive'
import { openSettle } from '../utils/open-settle'
import { ForgiveForm } from './forgive-form'
import { SettleForm } from './settle-form'
import { closeDebtForm } from '../utils/debt-form'

interface BalanceLineProps {
  person: Named
  balance: Balance
  /** Undefined until they are read. */
  wallets: DebtWallet[] | undefined
  categories: StoredCategory[]
  /** The keys act on this balance. */
  hasKeys: boolean
  onSettle: (draft: SettleDraft) => Promise<void>
  onForgive: (values: ForgiveValues) => Promise<void>
}

export function BalanceLine({
  person,
  balance,
  wallets,
  categories,
  hasKeys,
  onSettle,
  onForgive,
}: BalanceLineProps) {
  const { currency, debt } = balance
  const activeWallets = activeWalletsOf(currency, wallets ?? [])
  const askedForm = useOpenForm(({ open }) =>
    open?.personId === person.id && open.currency === currency ? open.form : undefined,
  )
  // A key can ask before the wallets have loaded here, and a form that starts without them keeps none.
  const openForm = activeWallets.length > 0 ? askedForm : undefined
  const settleRef = useRef<HTMLButtonElement>(null)
  const forgiveRef = useRef<HTMLButtonElement>(null)

  return (
    <li>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="mr-auto text-base">
          {debt > 0 ? `${person.name} owes you` : `You owe ${person.name}`}{' '}
          <b className={cn('tabular-nums', debt < 0 && 'text-danger')}>
            {unsignedAmount(debt, currency)}
          </b>
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            ref={settleRef}
            primary={!openForm}
            onClick={() => wallets && openSettle(person.id, balance, wallets)}
          >
            <HandCoins size={14} aria-hidden /> Settle{' '}
            {hasKeys && <KeyPill command="settle-debt" />}
          </Button>
          <Button
            ref={forgiveRef}
            onClick={() => wallets && openForgive(person.id, currency, wallets)}
          >
            <HeartHandshake size={14} aria-hidden /> Forgive the rest{' '}
            {hasKeys && <KeyPill command="forgive-debt" />}
          </Button>
        </div>
      </div>
      {openForm === 'settle' && (
        <SettleForm
          name={person.name}
          balance={balance}
          wallets={activeWallets}
          onSettle={onSettle}
          onCancel={() => {
            closeDebtForm()
            settleRef.current?.focus()
          }}
        />
      )}
      {openForm === 'forgive' && (
        <ForgiveForm
          balance={balance}
          wallets={activeWallets}
          categories={categories}
          onForgive={onForgive}
          onCancel={() => {
            closeDebtForm()
            forgiveRef.current?.focus()
          }}
        />
      )}
    </li>
  )
}
