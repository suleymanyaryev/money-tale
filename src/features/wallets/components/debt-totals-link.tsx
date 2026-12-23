import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { debtTotals } from '../logic/debt-totals'
import { MissingRates } from './missing-rates'

interface DebtTotalsLinkProps {
  totals: ReturnType<typeof debtTotals>
  mainCurrency: CurrencyCode
}

export function DebtTotalsLink({ totals, mainCurrency }: DebtTotalsLinkProps) {
  const { owedToYou, owedByYou, missing } = totals
  return (
    <>
      <Link
        to="/debts"
        className="-mx-2 mt-1.5 flex items-center justify-between gap-2 rounded-ui px-2 py-1 hover:bg-tint"
      >
        <dl className="grid grid-cols-[auto_auto] gap-x-6 text-sm">
          <dt className="text-muted">Owed to you</dt>
          <dd className="text-right font-semibold tabular-nums">
            {formatAmount(owedToYou, mainCurrency)} {mainCurrency}
          </dd>
          <dt className="text-muted">Owed by you</dt>
          <dd
            className={cn('text-right font-semibold tabular-nums', owedByYou > 0 && 'text-danger')}
          >
            {formatAmount(owedByYou, mainCurrency)} {mainCurrency}
          </dd>
        </dl>
        <ChevronRight size={16} aria-hidden className="text-muted" />
      </Link>
      {missing.length > 0 && <MissingRates currencies={missing} />}
    </>
  )
}
