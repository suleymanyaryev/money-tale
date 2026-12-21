import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import type { CategoryLook } from '../logic/category-looks'
import type { ListedTransaction } from '../logic/day-cards'
import { CategoryLabel } from './category-label'
import { FinishMark } from './finish-mark'

interface BatchGridProps {
  rows: ListedTransaction[]
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
}

export function BatchGrid({ rows, looks, items, wallets }: BatchGridProps) {
  if (rows.length === 0) {
    return (
      <div className="grid content-center justify-items-center gap-1 py-10 text-center text-muted">
        <b className="text-ink">Nothing in this batch yet</b>
        <span>
          Each line is saved when you press Enter, shows here, and lands in its day on the left.
        </span>
      </div>
    )
  }

  return (
    <div className="overflow-auto px-5">
      <table aria-label="Batch" className="w-full min-w-[660px] text-left">
        <thead className="sticky top-0 bg-page text-xs text-muted">
          <tr>
            <th scope="col" className="px-2 py-1.5 font-normal">
              Item
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-normal">
              Amount
            </th>
            <th scope="col" className="px-2 py-1.5 font-normal">
              Category
            </th>
            <th scope="col" className="px-2 py-1.5 font-normal">
              Wallet
            </th>
            <th scope="col" className="px-2 py-1.5 font-normal">
              Note
            </th>
            <th scope="col" className="px-2 py-1.5 font-normal">
              More
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-normal">
              Stored
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const wallet = wallets.find(({ id }) => id === row.walletId)!
            return (
              <tr key={row.id} className="h-10 border-b border-edge">
                <td className="px-2 font-semibold">
                  {items.find(({ id }) => id === row.itemId)?.name}
                </td>
                <td className="px-2 text-right tabular-nums">
                  {formatAmount(Math.abs(row.amount), wallet.currency)}
                </td>
                <td className="px-2">
                  <CategoryLabel
                    look={row.categoryId ? looks.get(row.categoryId) : undefined}
                    size={24}
                  />
                </td>
                <td className="px-2">{wallet.name}</td>
                <td className="px-2">{row.note}</td>
                <td className="px-2" />
                <td className="px-2">
                  <span className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                    {row.toFinish === 1 && <FinishMark />}
                    <span className={cn('tabular-nums', row.amount > 0 && 'text-good')}>
                      {formatAmount(row.amount, wallet.currency)} {wallet.currency}
                    </span>
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
