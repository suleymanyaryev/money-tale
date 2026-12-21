import { convertMinor } from '@/shared/money/money'

/** The amount in the main currency at the row's stored rate, or in the wallet's own currency. */
export const rowValue = (row: { amount: number; rate: number }, inMain: boolean) =>
  inMain ? convertMinor(row.amount, row.rate) : row.amount
