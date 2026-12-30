import type { ComponentProps } from 'react'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { RateList } from '@/shared/money/list-rate'
import { useTakeFocus } from '../hooks/use-take-focus'
import { rejectionKey, type CellField, type cellText, type GridRow } from '../logic/cell-value'
import type { MarkerNames } from '../logic/marker-text'
import { slipFields } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { gridStop } from '../utils/grid-selection'
import { SlipRow } from './slip-row'
import { TotalCheckPanel } from './total-check-panel'

interface SlipFieldsProps extends Pick<ComponentProps<typeof TotalCheckPanel>, 'check'> {
  /** The header as a row. */
  row: GridRow
  today: string
  /** Every one, archived ones too, because the header may keep one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived: number }[]
  names: MarkerNames
  /** Only a proposal needs them, whose rows are matched again when its shop changes. */
  rowLists?: Pick<Parameters<typeof cellText>[2], 'items' | 'categories'>
  rates: RateList
  /** The fields that the reader of a scan was not sure of. */
  doubts?: CellField[]
  /** The keyboard goes past the last field while the grid has no row. */
  onPastGrid?: () => void
}

/** The fields of a receipt's header, with the total check and what the fields refused. */
export function SlipFields({
  row,
  check,
  today,
  wallets,
  names,
  rowLists = { items: [], categories: [] },
  rates,
  doubts = [],
  onPastGrid,
}: SlipFieldsProps) {
  const rejected = useGrid((state) => state.rejected)
  useTakeFocus('slip', slipFields[0].id)

  // The wallet of a proposal may be deleted in another tab.
  const currency = wallets.find(({ id }) => id === row.walletId)?.currency ?? rates.main
  const lists = { currency, rates, today, wallets, ...rowLists, ...names }
  const editorLists = { ...lists, wallets: wallets.filter(({ archived }) => !archived) }
  // A discount is spread over saved lines, and a proposal has none.
  const fields = slipFields.filter(({ field }) => !(field === 'discount' && row.proposed))

  function move(from: number, by: -1 | 1) {
    const next = fields[from + by]
    // Past either end comes the grid, which is the last stop of the pane.
    const target = next ? document.querySelector<HTMLElement>(`#${next.id}`) : gridStop()
    if (target) {
      target.focus()
    } else {
      onPastGrid?.()
    }
  }

  const rowsOf = (inCheck: boolean) =>
    fields
      .filter((slipField) => 'inCheck' in slipField === inCheck)
      .map((slipField) => (
        <SlipRow
          key={slipField.id}
          slipField={slipField}
          unsure={doubts.includes(slipField.field)}
          row={row}
          lists={lists}
          editorLists={editorLists}
          last={slipField === fields.at(-1)}
          onMove={(by) => move(fields.indexOf(slipField), by)}
        />
      ))

  return (
    <>
      <div className="grid gap-2 border-field @md:grid-cols-2 @md:gap-x-4 @md:gap-y-1 @xl:row-span-2 @xl:content-start @xl:border-r-2 @xl:border-dashed @xl:pr-4 @3xl:grid-cols-3">
        {rowsOf(false)}
      </div>
      <TotalCheckPanel check={check} currency={currency}>
        {rowsOf(true)}
      </TotalCheckPanel>
      <div className="grid gap-2 empty:hidden @xl:col-span-2 @xl:row-start-3">
        {fields.map(({ field }) => {
          const reason = rejected[rejectionKey(row.id, field)]?.reason
          return (
            reason && (
              <p key={field} role="status" className="text-xs font-semibold text-danger">
                Not kept: {reason}
              </p>
            )
          )
        })}
      </div>
    </>
  )
}
