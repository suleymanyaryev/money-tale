import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Button } from '@/shared/ui/button'
import { Kbd } from '@/shared/ui/kbd'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { CellEnd, CellField, MarkField } from '../logic/cell-value'
import type { ListedTransaction } from '../logic/day-cards'
import {
  asQuickLine,
  detailDate,
  detailFields,
  impliedRateText,
  pricePerUnitText,
  signedAmount,
} from '../logic/details'
import { detailsEditKey, detailsKey } from '../logic/details-keys'
import { linesText, receiptName } from '../logic/receipt-text'
import { totalCheck, type SavedReceipt } from '../logic/total-check'
import { savedRow } from '../logic/grid-rows'
import type { RateList } from '../logic/list-rate'
import type { LastUsed } from '../logic/quick-line'
import { useDetails } from '../stores/details'
import { selectField } from '../utils/details-selection'
import { editCell, editStart, switchMark } from '../utils/edit-cell'
import { focusList } from '../utils/focus-list'
import { continueReceipt } from '../utils/receipt-actions'
import { DetailsRow } from './details-row'

interface DetailsPaneProps {
  row: ListedTransaction
  /** The one it is a line of. */
  receipt: SavedReceipt | undefined
  today: string
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  names: MarkerNames
  lastUsed: LastUsed
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; kind: 'expense' | 'income' | null; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  rates: RateList
}

export function DetailsPane({
  row,
  receipt,
  today,
  looks,
  items,
  names,
  lastUsed,
  categories,
  wallets,
  rates,
}: DetailsPaneProps) {
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  const category = categories.find(({ id }) => id === row.categoryId)
  const fields = detailFields.filter(
    (field) =>
      (field !== 'product' || row.productId !== null) &&
      (field !== 'price per unit' || row.quantity !== null) &&
      (field !== 'implied rate' || row.originalAmount !== null) &&
      (field !== 'refund' || category?.kind === 'expense') &&
      (field !== 'rate' || wallet.currency !== rates.main),
  )
  // One that is not shown, as the product of a transaction with none, gives way to the next.
  const field = useDetails((state) => state.field)
  const at = fields.findIndex((shown) => detailFields.indexOf(shown) >= detailFields.indexOf(field))
  const current = fields[at]!
  const editing = useDetails((state) => state.editing)
  const focus = useDetails((state) => state.focus)
  // Held by the current field while it is not edited, so the keys go to it.
  const focusRef = useRef<HTMLTableCellElement>(null)
  useEffect(() => {
    if (focus) {
      focusRef.current?.focus()
    }
  }, [focus, current, editing])
  const productName = names.products.find(({ id }) => id === row.productId)?.name
  const saved = savedRow(row)
  const lists = {
    currency: wallet.currency,
    rates,
    today,
    items,
    ...names,
    lastUsed,
    categories,
    wallets,
  }
  const active = {
    items,
    ...names,
    lastUsed,
    categories: categories.filter(({ archived }) => !archived),
    wallets: wallets.filter(({ archived }) => !archived),
  }
  const check = receipt && totalCheck(receipt.lines, receipt, wallets)
  const receiptCurrency = wallets.find(({ id }) => id === receipt?.walletId)?.currency
  const place = { at, count: fields.length, field: current }

  function onKeyDown(event: KeyboardEvent) {
    const action = detailsKey(event, place)
    if (!action) {
      return
    }
    event.preventDefault()
    if (action.kind === 'select') {
      selectField(fields[action.at]!)
    } else if (action.kind === 'edit') {
      useDetails.setState({ editing: editStart(saved, place.field as CellField, lists) })
    } else if (action.kind === 'switch') {
      void switchMark(saved, place.field as MarkField)
    } else if (action.kind === 'list') {
      focusList()
    }
  }

  function onEnd(
    field: CellField,
    end: CellEnd,
    key: Parameters<typeof detailsEditKey>[0] | undefined,
  ) {
    if (!key) {
      // The focus moved elsewhere, and stays there.
      useDetails.setState({ editing: undefined, focus: false })
      void editCell(saved, field, end, lists)
      return
    }
    const action = detailsEditKey(key, place)
    if (action?.kind !== 'keep') {
      selectField(place.field)
      return
    }
    selectField(fields[action.to]!)
    void editCell(saved, field, end, lists)
  }

  return (
    <div>
      <div className="flex items-baseline gap-3 border-b border-edge pb-2">
        <h2 className="text-base font-bold">Transaction</h2>
        <span className="text-sm text-muted">
          {detailDate(row.date)} · {wallet.name}
        </span>
        <span
          className={cn(
            'ml-auto text-xl font-bold tabular-nums',
            row.amount > 0 ? 'text-good' : 'text-danger',
          )}
        >
          {signedAmount(row.amount, wallet.currency)}
        </span>
      </div>

      <table
        role="grid"
        aria-label="Fields"
        onKeyDown={onKeyDown}
        className="mt-3 w-full max-w-[720px] table-fixed text-left text-[13px]"
      >
        <thead>
          <tr className="border-b border-field text-[11px] font-semibold tracking-wide text-muted uppercase">
            <th scope="col" className="w-32 px-2 py-1">
              Field
            </th>
            <th scope="col" className="px-2 py-1">
              Value
            </th>
            <th scope="col" className="w-52 px-2 py-1 max-sm:hidden">
              Stored as
            </th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => (
            <DetailsRow
              key={field}
              field={field}
              current={field === current}
              row={row}
              saved={saved}
              lists={lists}
              editorLists={active}
              look={looks.get(row.categoryId ?? '')}
              categoryKind={category?.kind}
              itemName={items.find(({ id }) => id === row.itemId)?.name}
              productName={productName}
              shown={{
                product: productName ?? '',
                'price per unit': pricePerUnitText(row, names.units, wallet.currency),
                'implied rate': impliedRateText(row, wallet.currency),
                receipt: check
                  ? `${receiptName(receipt.shopId, names.shops)} · ${linesText(check.count)} · ${formatAmount(check.paid, receiptCurrency!)} ${receiptCurrency}`
                  : '',
              }}
              event={names.events.find(({ id }) => id === row.eventId)}
              onEnd={onEnd}
              focusRef={focusRef}
            />
          ))}
        </tbody>
      </table>

      {row.receiptId && (
        <Button className="mt-3" onClick={() => void continueReceipt(row.receiptId!)}>
          Continue receipt
        </Button>
      )}

      <div className="mt-4 max-w-[720px]">
        <p className="mb-1 text-xs text-muted">As a quick line</p>
        <code className="block rounded-ui border border-edge bg-sunk px-3 py-2 font-mono text-[13px] break-words">
          {asQuickLine(row, { items, ...names, categories, wallets, rates })}
        </code>
      </div>

      <p className="mt-4 text-xs text-muted">
        <Kbd shortcut="j" /> <Kbd shortcut="k" /> field · Enter edits · Tab keeps and goes on ·{' '}
        <Kbd shortcut="h" /> list ·{' '}
        {/* In muted text a key cap longer than one letter is too faint to read. */}
        <span className="text-ink">
          <Kbd shortcut="prefix d" />
        </span>{' '}
        delete
      </p>
    </div>
  )
}
