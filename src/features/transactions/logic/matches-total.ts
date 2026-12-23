import { monthFlows, type FlowRow } from './month-flows'

/** The rows of one transfer, of which any may match, count as one match. */
export function matchCount(rows: { transferId: string | null }[]) {
  const transfers = new Set<string>()
  let single = 0
  for (const { transferId } of rows) {
    if (transferId) {
      transfers.add(transferId)
    } else {
      single++
    }
  }
  return single + transfers.size
}

export const matchesTotal = (
  rows: (FlowRow & { transferId: string | null })[],
  inMain: boolean,
) => ({ count: matchCount(rows), ...monthFlows(rows, inMain) })
