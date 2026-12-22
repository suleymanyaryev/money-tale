import type { CurrencyCode } from '@/shared/money/currencies'
import { useLastPrice } from '../hooks/use-last-price'
import type { GridRow } from '../logic/cell-value'
import { lastPlaceText } from '../logic/last-price'

interface LastBoughtProps {
  row: GridRow
  shops: { id: string; name: string }[]
  currency: CurrencyCode
}

/** What the Last cell of the row compares with, which a mouse reads in its title. */
export function LastBought({ row, shops, currency }: LastBoughtProps) {
  const last = useLastPrice(row, currency)
  return last && `Last bought: ${lastPlaceText(last, shops, row.date)}`
}
