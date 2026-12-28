import type { Named } from '@/shared/names/named'

export const receiptName = (shopId: string | null, shops: Named[]) =>
  shops.find(({ id }) => id === shopId)?.name ?? 'Receipt'

export const linesText = (count: number) => `${count} ${count === 1 ? 'line' : 'lines'}`

export const leftOutText = (leftOut: { currency: string; count: number }[]) =>
  [...leftOut.map(({ currency, count }) => `${count} in ${currency}`), 'not counted'].join(', ')
