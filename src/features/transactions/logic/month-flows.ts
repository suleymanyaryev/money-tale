import { rowValue } from './row-value'

export function monthFlows(
  rows: { amount: number; rate: number; refund: number }[],
  inMain: boolean,
) {
  let inflow = 0
  let outflow = 0
  for (const row of rows) {
    const value = rowValue(row, inMain)
    if (value > 0 && !row.refund) {
      inflow += value
    } else {
      outflow += value
    }
  }
  return { inflow, outflow, net: inflow + outflow }
}
