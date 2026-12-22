import { useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import { useTakeFocus } from '../hooks/use-take-focus'
import { rejectionKey, type CellField } from '../logic/cell-value'
import type { MarkerNames } from '../logic/marker-text'
import { headerRow, headerRowId, slipFields, type OpenReceipt } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { closeReceipt } from '../utils/receipt-actions'
import { SlipField } from './slip-field'

interface SlipProps {
  receipt: OpenReceipt
  today: string
  /** Every one, archived ones too, because the receipt may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  names: MarkerNames
}

const looks: Partial<Record<CellField, { placeholder: string; className: string }>> = {
  'shop name': {
    placeholder: 'Shop',
    className: 'text-lg font-bold [&_input]:py-1.5 [&_input]:text-center',
  },
  tags: { placeholder: '#home-ag', className: 'text-(--color-cat-amber)' },
  people: { placeholder: '@wife', className: 'text-(--color-cat-teal)' },
  event: { placeholder: '^Ramadan_2026', className: 'text-(--color-cat-purple)' },
}

export function Slip({ receipt, today, wallets, names }: SlipProps) {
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

  return (
    <aside
      aria-label="Receipt"
      className="flex flex-col gap-2 border-b border-edge bg-surface px-4 py-4 sm:min-h-0 sm:overflow-auto sm:border-r sm:border-b-0"
    >
      {slipFields.map(({ field, id, label }, index) => {
        const isShop = field === 'shop name'
        return (
          <div
            key={field}
            className={cn(
              'grid items-center gap-2 text-[13px] text-muted',
              !isShop && 'grid-cols-[62px_minmax(0,1fr)]',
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
              className={looks[field]?.className}
            />
          </div>
        )
      })}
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
