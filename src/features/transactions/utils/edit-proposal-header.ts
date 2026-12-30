import { cellText, rejectionKey, type CellEnd, type CellField } from '../logic/cell-value'
import type { CellChange, GridRow } from '../logic/cell-value'
import { shiftDay } from '../logic/days'
import { proposalHeaderId } from '../logic/proposal'
import { useGrid } from '../stores/grid'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { forgetRejected, keepOrReject, readTyped, reject, sayAndMakeNewNames } from './edit-cell'
import { noteKeeping } from './keep-edited-field'
import { showProposalMonth } from './list-view'
import { changeProposalHeader, matchRowsAgain } from './proposal'
import { resolveNewNames } from '@/db/new-names'
import { refusalOf } from '@/shared/errors/refusal-of'

type Lists = Parameters<typeof readTyped>[3]

/** A name made by hand takes a moment, and a field kept after it must not be overwritten by it. */
let lastKeep: Promise<unknown> = Promise.resolve()

/** The keeps so far, each with the new matches of its shop. A read that failed must not stop the later ones. */
let withMatches: Promise<unknown> = Promise.resolve()

/** Waits until the header has what was typed, and the rows have the matches of its shop. */
export const keepOfHeader = () => withMatches

/** Changes only the store, where `editSlip` saves to the open receipt. */
export function editProposalHeader(header: GridRow, field: CellField, end: CellEnd, lists: Lists) {
  const kept = keepHeaderField(lastKeep, header, field, end, lists)
  // The next field waits for this value only, as the matches of a shop that is no longer there are dropped.
  lastKeep = kept
  const change = withNewMatches(kept, end.text, lists)
  withMatches = Promise.allSettled([withMatches, change])
  noteKeeping(header, change)
  return change
}

/** With no matches read, the shop counts as refused: the rows still have those of the one before. */
async function withNewMatches(kept: Promise<CellChange | undefined>, text: string, lists: Lists) {
  const change = await kept
  const shopId = change?.shopId
  if (shopId === undefined) {
    return change
  }
  const refusal = await refusalOf(
    () => matchRowsAgain(shopId, lists),
    'The rows could not be matched to this shop. Press Enter to try again.',
  )
  if (refusal === undefined || openProposal(useScanQueue.getState())?.header.shopId !== shopId) {
    return change
  }
  reject(proposalHeaderId, 'shop name', text, refusal)
  return undefined
}

async function keepHeaderField(
  before: Promise<unknown>,
  header: GridRow,
  field: CellField,
  end: CellEnd,
  lists: Lists,
): Promise<CellChange | undefined> {
  const { text } = end
  if (
    text === cellText(header, field, lists) &&
    useGrid.getState().rejected[rejectionKey(header.id, field)] === undefined
  ) {
    return {}
  }
  await before
  const reading = await readTyped(header, field, end, lists)
  if (!reading) {
    return
  }
  const { change } = reading
  const isKept = await keepOrReject(
    header.id,
    field,
    () => text,
    async () => changeProposalHeader(await resolveNewNames(change), lists.wallets),
  )
  if (!isKept) {
    return
  }
  if (change.date) {
    showProposalMonth()
  }
  return sayAndMakeNewNames(change)
}

export function stepProposalDate(days: number) {
  const { date } = openProposal(useScanQueue.getState())!.header
  changeProposalHeader({ date: shiftDay(date, days) }, [])
  forgetRejected(proposalHeaderId, 'date')
  showProposalMonth()
}
