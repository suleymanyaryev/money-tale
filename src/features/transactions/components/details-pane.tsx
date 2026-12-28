import { correctionCategory } from '@/shared/category/built-in-categories'
import { KeyPill } from '@/shared/commands/key-pill'
import { fullDayText } from '@/shared/date/calendar-date'
import { cn } from '@/shared/lib/cn'
import type { CurrencyCode } from '@/shared/money/currencies'
import { Button } from '@/shared/ui/button'
import { minusOnlyAmount, signedAmount } from '@/shared/money/amount-text'
import type { CategoryLook } from '../logic/category-looks'
import type { MarkerNames } from '../logic/marker-text'
import type { CellEnd, CellField, MarkField } from '../logic/cell-value'
import type { ListedTransaction } from '../logic/day-cards'
import {
  asQuickLine,
  debtDetailFields,
  detailFields,
  impliedRateText,
  pricePerUnitText,
  type DetailField,
} from '../logic/details'
import { lastBoughtText } from '../logic/last-price'
import { linesText, receiptName } from '../logic/receipt-text'
import { totalCheck, type SavedReceipt } from '../logic/total-check'
import { savedRow } from '../logic/grid-rows'
import type { RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import type { LastUsed } from '../logic/filled-by-name'
import { useDetailsFields } from '../hooks/use-details-fields'
import { useLastPrice } from '../hooks/use-last-price'
import { useDetails } from '../stores/details'
import { editCell, editStart, switchMark } from '../utils/edit-cell'
import { continueReceipt } from '../utils/receipt-actions'
import { DetailsFrame } from './details-frame'
import { DetailsRow } from './details-row'
import { isDebt } from '../logic/is-debt'

interface DetailsPaneProps {
  row: ListedTransaction
  /** The one it is a line of. */
  receipt: SavedReceipt | undefined
  today: string
  looks: Map<string, CategoryLook>
  items: Named[]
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
  const onDebt = isDebt(row)
  const saved = savedRow(row)
  const last = useLastPrice(saved, wallet.currency)
  const ordinaryFields = detailFields.filter(
    (field) =>
      (field !== 'product' || row.productId !== null) &&
      (field !== 'price per unit' || row.quantity !== null) &&
      (field !== 'last price' || last !== undefined) &&
      (field !== 'implied rate' || row.originalAmount !== null) &&
      (field !== 'refund' || category?.kind === 'expense') &&
      (field !== 'rate' || wallet.currency !== rates.main),
  )
  const fields = onDebt ? debtDetailFields : ordinaryFields
  const { current, focusRef, onKeyDown, endEdit } = useDetailsFields<DetailField>(
    onDebt ? debtDetailFields : detailFields,
    fields,
  )
  const productName = names.products.find(({ id }) => id === row.productId)?.name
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

  function act(kind: 'edit' | 'switch') {
    if (kind === 'edit') {
      useDetails.setState({ editing: editStart(saved, current as CellField, lists) })
    } else {
      void switchMark(saved, current as MarkField)
    }
  }

  function onEnd(field: CellField, end: CellEnd, key: Parameters<typeof endEdit>[0]) {
    if (endEdit(key)) {
      void editCell(saved, field, end, lists)
    }
  }

  return (
    <DetailsFrame
      title={onDebt ? 'Debt' : 'Transaction'}
      about={`${fullDayText(row.date)} · ${wallet.name}`}
      amount={
        <span className={cn(!onDebt && (row.amount > 0 ? 'text-good' : 'text-danger'))}>
          {signedAmount(row.amount, wallet.currency)}
        </span>
      }
      onKeyDown={(event) => onKeyDown(event, act)}
      action={
        row.receiptId && (
          <Button className="mt-3" onClick={() => void continueReceipt(row.receiptId!)}>
            Continue receipt <KeyPill command="continue-receipt" />
          </Button>
        )
      }
      quickLine={
        row.categoryId === correctionCategory.id
          ? undefined
          : asQuickLine(row, { items, ...names, categories, wallets })
      }
    >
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
          itemName={items.find(({ id }) => id === row.itemId)?.name}
          shown={{
            product: productName ?? '',
            'price per unit': pricePerUnitText(row, names.units, wallet.currency),
            'last price': last
              ? lastBoughtText(last, names, { currency: wallet.currency, date: row.date })
              : '',
            'implied rate': impliedRateText(row, wallet.currency),
            receipt: check
              ? `${receiptName(receipt.shopId, names.shops)} · ${linesText(check.count)} · ${minusOnlyAmount(check.paid, receiptCurrency!)}`
              : '',
          }}
          onEnd={onEnd}
          focusRef={focusRef}
        />
      ))}
    </DetailsFrame>
  )
}
