import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Kbd } from '@/shared/ui/kbd'
import { undoLatest } from '@/shared/undo/undo-store'
import type { CategoryLook } from '../logic/category-looks'
import type { CreatableList } from '../logic/suggestions'
import type { CellField } from '../logic/cell-value'
import type { ListedTransaction } from '../logic/day-cards'
import { asQuickLine, detailDate, detailFields, signedAmount } from '../logic/details'
import { detailsEditKey, detailsKey } from '../logic/details-keys'
import { savedRow } from '../logic/grid-rows'
import { useDetails } from '../stores/details'
import { selectField } from '../utils/details-selection'
import { deleteWithUndo } from '../utils/delete-transaction'
import { editCell, editStart, switchFinish } from '../utils/edit-cell'
import { focusList, focusListBox } from '../utils/focus-list'
import { openAdd } from '../utils/open-add'
import { DetailsRow } from './details-row'

interface DetailsPaneProps {
  row: ListedTransaction
  today: string
  looks: Map<string, CategoryLook>
  items: { id: string; name: string }[]
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  events: { id: string; name: string; startDate: string | null; endDate: string | null }[]
  shops: { id: string; name: string }[]
  /** Every one, archived ones too, because a row may keep one. */
  categories: { id: string; name: string; kind: 'expense' | 'income'; archived: number }[]
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
}

export function DetailsPane({
  row,
  today,
  looks,
  items,
  people,
  tags,
  events,
  shops,
  categories,
  wallets,
}: DetailsPaneProps) {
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
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  const category = categories.find(({ id }) => id === row.categoryId)
  const saved = savedRow(row)
  const lists = {
    currency: wallet.currency,
    today,
    items,
    people,
    tags,
    events,
    shops,
    categories,
    wallets,
  }
  const active = {
    items,
    people,
    tags,
    events,
    shops,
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
    end: { text: string; create?: CreatableList },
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
          {detailFields.map((field, index) => (
            <DetailsRow
              key={field}
              field={field}
              index={index}
              row={row}
              saved={saved}
              lists={lists}
              editorLists={active}
              look={looks.get(row.categoryId ?? '')}
              categoryKind={category?.kind}
              itemName={items.find(({ id }) => id === row.itemId)?.name}
              event={events.find(({ id }) => id === row.eventId)}
              onEnd={onEnd}
              focusRef={focusRef}
            />
          ))}
        </tbody>
      </table>

      <div className="mt-4 max-w-[720px]">
        <p className="mb-1 text-xs text-muted">As a quick line</p>
        <code className="block rounded-ui border border-edge bg-sunk px-3 py-2 font-mono text-[13px] break-words">
          {asQuickLine(row, { items, people, tags, events, shops, categories, wallets })}
        </code>
      </div>

      <p className="mt-4 text-xs text-muted">
        <Kbd shortcut="j" /> <Kbd shortcut="k" /> field · Enter edits · Tab keeps and goes on · Esc
        back to adding · <Kbd shortcut="h" /> list · <Kbd shortcut="d" /> delete
      </p>
    </div>
  )
}
