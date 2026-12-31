import type { RefObject } from 'react'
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
import { isMark, isShownOnly, type DetailField, type ShownOnlyField } from '../logic/details'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { CellEditor } from './cell-editor'
import { DetailValue } from './detail-value'
import { FieldRow } from './field-row'
import { LastPriceValue } from './last-price-value'
import { isDebt } from '../logic/is-debt'

const titles: Record<DetailField, string> = {
  item: 'Item',
  product: 'Product',
  category: 'Category',
  amount: 'Amount',
  quantity: 'Quantity',
  'price per unit': 'Price per unit',
  'last price': 'Last price',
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
  itemName: string | undefined
  /** What the fields that are only shown hold. */
  shown: Record<ShownOnlyField, string>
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
  itemName = '',
  shown,
  onEnd,
  focusRef,
}: DetailsRowProps) {
  const editing = useDetails((state) => state.editing)
  const rejected = useGrid((state) => state.rejected)
  const isOnePerson = field === 'people' && isDebt(row)
  const onlyShown = isShownOnly(field)
  const editable = !onlyShown && !isMark(field)
  function text() {
    // The product, which the cell's own text would be, has the row below it.
    if (field === 'item') {
      return itemName
    }
    if (onlyShown) {
      return shown[field]
    }
    return editable ? cellText(saved, field, lists) : ''
  }
  const rejection = onlyShown ? undefined : rejected[rejectionKey(row.id, field)]
  return (
    <FieldRow
      field={field}
      title={isOnePerson ? 'Person' : titles[field]}
      current={current}
      rejection={rejection}
      focusRef={focusRef}
      editor={
        current &&
        editing !== undefined &&
        editable && (
          <CellEditor
            field={field}
            name={isOnePerson ? 'person' : field}
            initial={editing}
            lists={editorLists}
            onEnd={(end, key) => onEnd(field, end, key)}
          />
        )
      }
    >
      {field === 'last price' && row.itemId ? (
        <LastPriceValue text={text()} itemId={row.itemId} productId={row.productId} />
      ) : (
        <DetailValue
          field={field}
          row={row}
          text={text()}
          look={look}
          currency={lists.currency}
          mainCurrency={lists.rates.main}
        />
      )}
    </FieldRow>
  )
}
