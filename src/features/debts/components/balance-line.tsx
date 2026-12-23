import { cn } from '@/shared/lib/cn'
import { unsignedAmount } from '@/shared/money/amount-text'
import type { Balance } from '../logic/balance-words'

interface BalanceLineProps {
  name: string
  balance: Balance
}

export function BalanceLine({ name, balance: { currency, debt } }: BalanceLineProps) {
  return (
    <li className="text-base">
      {debt > 0 ? `${name} owes you` : `You owe ${name}`}{' '}
      <b className={cn('tabular-nums', debt < 0 && 'text-danger')}>
        {unsignedAmount(debt, currency)}
      </b>
    </li>
  )
}
