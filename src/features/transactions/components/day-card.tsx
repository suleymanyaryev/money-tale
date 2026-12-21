import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { DayCard as DayCardData } from '../logic/day-cards'
import { CategoryLabel } from './category-label'
import { FinishMark } from './finish-mark'

interface DayCardProps {
  card: DayCardData
  looks: Map<string, CategoryLook>
  currencyOf: (walletId: string) => CurrencyCode
  mainCurrency: CurrencyCode
}

export function DayCard({ card, looks, currencyOf, mainCurrency }: DayCardProps) {
  return (
    <section
      aria-label={`${card.title} ${card.day} ${card.monthYear}`}
      className="shrink-0 rounded-xl border border-edge bg-surface"
    >
      <div className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 pt-2.5 pb-1.5">
        <span className="text-center text-[27px] leading-none font-semibold tabular-nums">
          {card.day}
        </span>
        <span className="text-xs leading-snug">
          <b className="block text-sm">{card.title}</b>
          <span className="text-muted">{card.monthYear}</span>
        </span>
        <span className="font-semibold tabular-nums">
          {formatAmount(card.total, mainCurrency)} {mainCurrency}
        </span>
      </div>
      <ul>
        {card.rows.map((row) => {
          const currency = currencyOf(row.walletId)
          return (
            <li
              key={row.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 py-1.5 last:pb-2.5"
            >
              <span className="min-w-0">
                <span className="block font-semibold">
                  <CategoryLabel
                    look={row.categoryId ? looks.get(row.categoryId) : undefined}
                    size={32}
                  />
                </span>
                {row.note && (
                  <span className="block truncate text-[13px] text-muted">{row.note}</span>
                )}
              </span>
              <span className="grid justify-items-end">
                <span className={cn('tabular-nums', row.amount > 0 ? 'text-good' : 'text-danger')}>
                  {row.amount > 0 && '+'}
                  {formatAmount(row.amount, currency)} {currency}
                </span>
                {row.toFinish === 1 && <FinishMark />}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
