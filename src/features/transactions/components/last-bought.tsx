import type { CurrencyCode } from '@/shared/money/currencies'
import { useLastPrice } from '../hooks/use-last-price'
import type { GridRow } from '../logic/cell-value'
import { lastBoughtText } from '../logic/last-price'

interface LastBoughtProps {
  row: GridRow
  names: Parameters<typeof lastBoughtText>[1]
  currency: CurrencyCode
}

/** What the Last cell of the row compares with, which a mouse reads in its title. */
export function LastBought({ row, names, currency }: LastBoughtProps) {
  const last = useLastPrice(row, currency)
  return last && `Last bought: ${lastBoughtText(last, names, { currency, date: row.date })}`
}
