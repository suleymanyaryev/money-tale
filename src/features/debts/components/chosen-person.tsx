import { cn } from '@/shared/lib/cn'
import { formatAmount } from '@/shared/money/money'
import type { PersonWithDebts } from '../logic/people-with-debts'

export function ChosenPerson({ person: { name, balances } }: { person: PersonWithDebts }) {
  return (
    <div className="grid max-w-2xl gap-5">
      {/* The pane has nothing else that can take the keyboard. */}
      <h2 tabIndex={-1} className="text-lg font-bold">
        {name}
      </h2>
      <ul aria-label="Balances" className="grid gap-2 text-base">
        {balances.map(({ currency, debt }) => (
          <li key={currency}>
            {debt > 0 ? `${name} owes you` : `You owe ${name}`}{' '}
            <b className={cn('tabular-nums', debt < 0 && 'text-danger')}>
              {formatAmount(Math.abs(debt), currency)} {currency}
            </b>
          </li>
        ))}
      </ul>
    </div>
  )
}
