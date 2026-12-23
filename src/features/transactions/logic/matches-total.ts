import { monthFlows, type FlowRow } from './month-flows'

/** The rows of one transfer, of which any may match, count as one match. */
export function matchesTotal(rows: (FlowRow & { transferId: string | null })[], inMain: boolean) {
  const transfers = new Set<string>()
  let single = 0
  for (const { transferId } of rows) {
    if (transferId) {
      transfers.add(transferId)
    } else {
      single++
    }
  }
  return { count: single + transfers.size, ...monthFlows(rows, inMain) }
}
