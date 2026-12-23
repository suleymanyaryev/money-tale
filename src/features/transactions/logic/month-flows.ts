import { rowValue } from './row-value'

export type FlowRow = Parameters<typeof rowValue>[0] & { refund: number }

export function monthFlows(rows: FlowRow[], inMain: boolean) {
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
