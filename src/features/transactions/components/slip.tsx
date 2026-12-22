import { useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useTakeFocus } from '../hooks/use-take-focus'
import { rejectionKey, type CellField } from '../logic/cell-value'
import type { MarkerNames } from '../logic/marker-text'
import { headerRow, headerRowId, slipFields, type OpenReceipt } from '../logic/slip'
import { totalCheck } from '../logic/total-check'
import { useGrid } from '../stores/grid'
import { closeReceipt } from '../utils/receipt-actions'
import { SlipField } from './slip-field'
import { TotalCheckPanel } from './total-check-panel'

interface SlipProps {
  receipt: OpenReceipt
  /** The saved lines of the receipt. */
  lines: { walletId: string; amount: number }[]
  today: string
  /** Every one, archived ones too, because the receipt may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  names: MarkerNames
}

const looks: Partial<Record<CellField, { placeholder: string; className?: string }>> = {
  'shop name': {
    placeholder: 'Shop',
    className: 'text-lg font-bold [&_input]:py-1.5 [&_input]:text-center',
  },
  tags: { placeholder: '#home-ag', className: 'text-(--color-cat-amber)' },
  people: { placeholder: '@wife', className: 'text-(--color-cat-teal)' },
  event: { placeholder: '^Ramadan_2026', className: 'text-(--color-cat-purple)' },
  discount: { placeholder: '10% or total' },
}

export function Slip({ receipt, lines, today, wallets, names }: SlipProps) {
  const rejected = useGrid((state) => state.rejected)
  const closeRef = useRef<HTMLButtonElement>(null)
  useTakeFocus('slip', slipFields[0].id)

  const row = headerRow(receipt)
  // A header with no lines does not keep its wallet from being deleted.
  const currency = wallets.find(({ id }) => id === receipt.walletId)?.currency ?? 'TMT'
  const lists = { currency, today, items: [], categories: [], wallets, ...names }
  const editorLists = { ...lists, wallets: wallets.filter(({ archived }) => !archived) }

  function move(from: number, by: -1 | 1) {
    const next = slipFields[from + by]
    // Past either end comes the grid, which is the last stop of the pane.
    const cell = document.querySelector<HTMLElement>('[aria-label="Batch"] [tabindex="0"]')
    const target = next ? document.querySelector<HTMLElement>(`#${next.id}`) : cell
    ;(target ?? closeRef.current)?.focus()
  }

  const fieldsOf = (inCheck: boolean) =>
    slipFields.map((slipField, index) => {
      const { field, id, label } = slipField
      if ('inCheck' in slipField !== inCheck) {
        return null
      }
      const isShop = field === 'shop name'
      return (
        <div
          key={field}
          className={cn(
            'grid items-center gap-2 text-[13px] text-muted',
            !isShop &&
              (inCheck ? 'grid-cols-[84px_minmax(0,1fr)]' : 'grid-cols-[62px_minmax(0,1fr)]'),
          )}
        >
          {!isShop && <span aria-hidden>{label}</span>}
          <SlipField
            field={field}
            id={id}
            label={label}
            placeholder={looks[field]?.placeholder}
            row={row}
            lists={lists}
            editorLists={editorLists}
            last={index === slipFields.length - 1}
            onMove={(by) => move(index, by)}
            className={cn(looks[field]?.className, inCheck && 'tabular-nums [&_input]:text-right')}
          />
        </div>
      )
    })

  return (
    <aside
      aria-label="Receipt"
      className="flex flex-col gap-2 border-b border-edge bg-surface px-4 py-4 sm:min-h-0 sm:overflow-auto sm:border-r sm:border-b-0"
    >
      {fieldsOf(false)}
      <TotalCheckPanel check={totalCheck(lines, receipt, wallets)} currency={currency}>
        {fieldsOf(true)}
      </TotalCheckPanel>
      {slipFields.map(({ field }) => {
        const reason = rejected[rejectionKey(headerRowId, field)]?.reason
        return (
          reason && (
            <p key={field} role="status" className="text-xs font-semibold text-danger">
              Not kept. {reason}
            </p>
          )
        )
      })}
      <Button ref={closeRef} className="mt-auto justify-center" onClick={() => void closeReceipt()}>
        Close receipt <Kbd shortcut="prefix r" />
      </Button>
    </aside>
  )
}
