import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'
import { Kbd } from '@/shared/ui/kbd'
import { undoLatest } from '@/shared/undo/undo-store'
import type { CategoryLook } from '../logic/category-looks'
import { cellText, rejectionKey, type CellField } from '../logic/cell-value'
import type { ListedTransaction } from '../logic/day-cards'
import {
  asQuickLine,
  detailDate,
  detailFields,
  signedAmount,
  storedAs,
  type DetailField,
} from '../logic/details'
import { detailsEditKey, detailsKey } from '../logic/details-keys'
import { savedRow } from '../logic/grid-rows'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { selectField } from '../utils/details-selection'
import { deleteWithUndo } from '../utils/delete-transaction'
import { editCell, editStart, switchFinish } from '../utils/edit-cell'
import { focusList, focusListBox } from '../utils/focus-list'
import { openAdd } from '../utils/open-add'
import { CategoryLabel } from './category-label'
import { CellEditor } from './cell-editor'

interface DetailsPaneProps {
  row: ListedTransaction
  today: string
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; kind: 'expense' | 'income'; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
}

const titles: Record<DetailField, string> = {
  item: 'Item',
  category: 'Category',
  amount: 'Amount',
  wallet: 'Wallet',
  date: 'Date',
  note: 'Note',
  finish: 'To finish',
}

export function DetailsPane({ row, today, looks, items, categories, wallets }: DetailsPaneProps) {
  const at = useDetails((state) => state.at)
  const editing = useDetails((state) => state.editing)
  const focus = useDetails((state) => state.focus)
  // Held by the current field while it is not edited, so the keys go to it.
  const focusRef = useRef<HTMLTableCellElement>(null)
  useEffect(() => {
    if (focus) {
      focusRef.current?.focus()
    }
  }, [focus, at, editing])
  const rejected = useGrid((state) => state.rejected)
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  const category = categories.find(({ id }) => id === row.categoryId)
  const saved = savedRow(row)
  const lists = { currency: wallet.currency, today, items, categories, wallets }
  const active = {
    items,
    categories: categories.filter(({ archived }) => !archived),
    wallets: wallets.filter(({ archived }) => !archived),
  }
  const place = { at, count: detailFields.length, field: detailFields[at]! }

  function onKeyDown(event: KeyboardEvent) {
    const action = detailsKey(event, place)
    if (!action) {
      return
    }
    // The section shortcuts of the app must not see the keys the pane owns.
    event.preventDefault()
    event.stopPropagation()
    if (action.kind === 'select') {
      selectField(action.at)
    } else if (action.kind === 'edit') {
      useDetails.setState({ editing: editStart(saved, place.field as CellField, lists) })
    } else if (action.kind === 'switch') {
      void switchFinish(saved)
    } else if (action.kind === 'add') {
      openAdd()
    } else if (action.kind === 'list') {
      focusList()
    } else if (action.kind === 'delete') {
      void deleteWithUndo(row.id)
      focusListBox()
    } else if (action.kind === 'undo') {
      void undoLatest()
    }
  }

  function onEnd(
    field: CellField,
    end: { text: string; create: boolean },
    key: Parameters<typeof detailsEditKey>[0],
  ) {
    const action = detailsEditKey(key, place)
    if (action?.kind !== 'keep') {
      selectField(at)
      return
    }
    selectField(action.to)
    void editCell(saved, field, end.text, lists, end.create)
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
            <th scope="col" className="w-24 px-2 py-1">
              Field
            </th>
            <th scope="col" className="px-2 py-1">
              Value
            </th>
            <th scope="col" className="w-52 px-2 py-1">
              Stored as
            </th>
          </tr>
        </thead>
        <tbody>
          {detailFields.map((field, index) => {
            const current = index === at
            const rejection = rejected[rejectionKey(row.id, field)]
            return (
              <tr key={field} className={cn('h-8 border-b border-edge', current && 'bg-tint')}>
                <th scope="row" className="px-2 font-normal text-muted">
                  {titles[field]}
                </th>
                <td
                  ref={current && editing === undefined ? focusRef : undefined}
                  role="gridcell"
                  tabIndex={current ? 0 : -1}
                  aria-selected={current}
                  aria-invalid={rejection ? true : undefined}
                  onClick={() => useDetails.setState({ at: index })}
                  onFocus={() => !current && useDetails.setState({ at: index })}
                  className={cn(
                    'border-x border-edge px-2 outline-none',
                    current && 'ring-2 ring-accent ring-inset',
                    rejection && 'bg-danger-soft text-danger',
                  )}
                >
                  {current && editing !== undefined && field !== 'finish' ? (
                    <CellEditor
                      field={field}
                      initial={editing}
                      lists={active}
                      onEnd={(end, key) => onEnd(field, end, key)}
                    />
                  ) : (
                    <Value
                      field={field}
                      row={row}
                      text={field === 'finish' ? '' : cellText(saved, field, lists)}
                      look={looks.get(row.categoryId ?? '')}
                      currency={wallet.currency}
                      rejection={rejection}
                    />
                  )}
                </td>
                <td role="gridcell" className="truncate px-2 font-mono text-[11px] text-muted">
                  {rejection
                    ? 'not kept'
                    : storedAs(field, row, {
                        currency: wallet.currency,
                        categoryKind: category?.kind,
                        itemName: items.find(({ id }) => id === row.itemId)?.name,
                      })}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="mt-4 max-w-[720px]">
        <p className="mb-1 text-xs text-muted">As a quick line</p>
        <code className="block rounded-ui border border-edge bg-sunk px-3 py-2 font-mono text-[13px] break-words">
          {asQuickLine(row, { items, categories, wallets })}
        </code>
      </div>

      <p className="mt-4 text-xs text-muted">
        <Kbd shortcut="j" /> <Kbd shortcut="k" /> field · Enter edits · Tab keeps and goes on · Esc
        back to adding · <Kbd shortcut="h" /> list · <Kbd shortcut="d" /> delete
      </p>
    </div>
  )
}

interface ValueProps {
  field: DetailField
  row: ListedTransaction
  text: string
  look: CategoryLook | undefined
  currency: CurrencyCode
  rejection: { text: string; reason: string } | undefined
}

function Value({ field, row, text, look, currency, rejection }: ValueProps) {
  if (rejection) {
    return (
      <span className="block truncate">
        {rejection.text} · {rejection.reason}
      </span>
    )
  }
  if (field === 'category') {
    return <CategoryLabel look={look} size={18} />
  }
  if (field === 'finish') {
    return row.toFinish ? 'yes' : 'no'
  }
  if (field === 'amount') {
    return <span className="tabular-nums">{formatAmount(Math.abs(row.amount), currency)}</span>
  }
  if (field === 'date') {
    return detailDate(row.date)
  }
  return text ? (
    <span className="block truncate">{text}</span>
  ) : (
    <span className="text-muted">none</span>
  )
}
