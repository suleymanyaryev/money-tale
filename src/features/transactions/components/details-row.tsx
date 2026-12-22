import type { RefObject } from 'react'
import { cn } from '@/shared/lib/cn'
import type { CategoryLook } from '../logic/category-looks'
import {
  cellText,
  rejectionKey,
  type CellEnd,
  type CellField,
  type GridRow,
} from '../logic/cell-value'
import type { ListedTransaction } from '../logic/day-cards'
import { detailsEditKey } from '../logic/details-keys'
import {
  isMark,
  isShownOnly,
  storedAs,
  type DetailField,
  type ShownOnlyField,
} from '../logic/details'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { CellEditor } from './cell-editor'
import { DetailValue } from './detail-value'

const titles: Record<DetailField, string> = {
  item: 'Item',
  product: 'Product',
  category: 'Category',
  amount: 'Amount',
  quantity: 'Quantity',
  'price per unit': 'Price per unit',
  'before discount': 'Before discount',
  period: 'Period',
  'original amount': 'Original amount',
  'implied rate': 'Implied rate',
  refund: 'Refund',
  rate: 'Rate',
  wallet: 'Wallet',
  people: 'People',
  tags: 'Tags',
  event: 'Event',
  shop: 'Shop',
  date: 'Date',
  note: 'Note',
  finish: 'To finish',
  receipt: 'Receipt',
}

interface DetailsRowProps {
  field: DetailField
  /** The field the keys go to. */
  current: boolean
  row: ListedTransaction
  saved: GridRow
  lists: Parameters<typeof cellText>[2]
  editorLists: Parameters<typeof CellEditor>[0]['lists']
  look: CategoryLook | undefined
  categoryKind: 'expense' | 'income' | null | undefined
  itemName: string | undefined
  productName: string | undefined
  /** What the fields that are only shown hold. */
  shown: Record<ShownOnlyField, string>
  event: { startDate: string | null; endDate: string | null } | undefined
  onEnd: (
    field: CellField,
    end: CellEnd,
    key: Parameters<typeof detailsEditKey>[0] | undefined,
  ) => void
  /** For the current field, which takes the focus when it is not edited. */
  focusRef: RefObject<HTMLTableCellElement | null>
}

export function DetailsRow({
  field,
  current,
  row,
  saved,
  lists,
  editorLists,
  look,
  categoryKind,
  itemName,
  productName,
  shown,
  event,
  onEnd,
  focusRef,
}: DetailsRowProps) {
  const editing = useDetails((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const onlyShown = isShownOnly(field)
  const editable = !onlyShown && !isMark(field)
  function text() {
    // The product, which the cell's own text would be, has the row below it.
    if (field === 'item') {
      return itemName ?? ''
    }
    if (onlyShown) {
      return shown[field]
    }
    return editable ? cellText(saved, field, lists) : ''
  }
  const rejection = onlyShown ? undefined : rejected[rejectionKey(row.id, field)]
  return (
    <tr className={cn('h-8 border-b border-edge', current && 'bg-tint')}>
      <th scope="row" className="px-2 font-normal text-muted">
        {titles[field]}
      </th>
      <td
        ref={current && editing === undefined ? focusRef : undefined}
        role="gridcell"
        tabIndex={current ? 0 : -1}
        aria-selected={current}
        aria-invalid={rejection ? true : undefined}
        onClick={() => useDetails.setState({ field })}
        onFocus={() => !current && useDetails.setState({ field })}
        className={cn(
          'border-x border-edge px-2 outline-none',
          current && 'ring-2 ring-accent ring-inset',
          rejection && 'bg-danger-soft text-danger',
        )}
      >
        {current && editing !== undefined && editable ? (
          <CellEditor
            field={field}
            initial={editing}
            lists={editorLists}
            onEnd={(end, key) => onEnd(field, end, key)}
          />
        ) : (
          <DetailValue
            field={field}
            row={row}
            text={text()}
            look={look}
            currency={lists.currency}
            rejection={rejection}
          />
        )}
      </td>
      <td role="gridcell" className="truncate px-2 font-mono text-[11px] text-muted max-sm:hidden">
        {rejection
          ? 'not kept'
          : storedAs(field, row, {
              currency: lists.currency,
              mainCurrency: lists.rates.main,
              categoryKind,
              itemName,
              productName,
              event,
            })}
      </td>
    </tr>
  )
}
