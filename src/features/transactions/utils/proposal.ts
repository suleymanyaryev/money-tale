import { printedTextsQuery } from '@/db/proposals'
import type { CellChange, CellField } from '../logic/cell-value'
import type { EmptyRow } from '../logic/grid-rows'
import { followHeader } from '../logic/grid-rows'
import {
  proposalGridRows,
  proposedFields,
  type ProposalRow,
  type RowLists,
} from '../logic/proposal'
import { doubtsLeft, type Proposal } from '../logic/proposal-warnings'
import { reasonsLeft } from '../logic/row-reasons'
import type { Wallet } from '../logic/wallet'
import { openProposal, useScanQueue } from '../stores/scan-queue'
import { withRateOfWallet } from './header-changes'
import { putScan } from './scan-queue'

// None of these writes to the database, and none does anything once the proposal or the row is gone.

function changeProposal(work: (proposal: Proposal) => Partial<Proposal>) {
  const proposal = openProposal(useScanQueue.getState())
  if (proposal) {
    putScan({ ...proposal, ...work(proposal) })
  }
}

/** As it is now, which the screen may not show yet. */
export function proposedRow(id: string) {
  const proposal = openProposal(useScanQueue.getState())
  return proposal && proposalGridRows(proposal.header, proposal.rows).find((row) => row.id === id)
}

/** For a row that the scan did not read. */
export function addProposedRow(id: string, row: EmptyRow, newNames: ProposalRow['newNames']) {
  const fields = { ...row }
  // Every row of a proposal is of its receipt.
  delete fields.onReceipt
  changeProposal(({ rows }) => ({
    rows: [...rows, { ...fields, id, newNames, printedText: null, unitPrice: null, reasons: [] }],
  }))
}

export const dropProposedRow = (id: string) =>
  changeProposal(({ rows }) => ({ rows: rows.filter((row) => row.id !== id) }))

/** Every edit of a cell of a proposed row. */
export const changeProposedRow = (
  id: string,
  change: (row: ProposalRow) => EmptyRow,
  ...edit: [field: CellField, change: CellChange, unitFilled: boolean]
) =>
  changeProposal(({ rows }) => ({
    rows: rows.map((row) => {
      if (row.id !== id) {
        return row
      }
      const typed = change(row)
      // The day and the shop are those of the header, whose cells a row does not have.
      delete typed.date
      delete typed.shopId
      const reasons = reasonsLeft(row.reasons, ...edit)
      const changed = { ...row, ...typed, reasons, line: undefined }
      return changed.itemId === row.itemId ? changed : { ...changed, newNames: undefined }
    }),
  }))

/** Every change of the header. The rows follow it as the lines of a receipt do. */
export const changeProposalHeader = (change: CellChange, wallets: Wallet[]) =>
  changeProposal(({ header, rows, warnings }) => {
    const ofRows = withRateOfWallet(change, header.walletId, wallets)
    return {
      header: {
        ...header,
        ...change,
        newNames: change.shopId === undefined ? header.newNames : undefined,
      },
      rows: rows.map((row) => followHeader(row, header, ofRows)),
      warnings: { ...warnings, doubts: doubtsLeft(warnings.doubts, change) },
    }
  })

/** Asked once for all rows of a shop. */
export const earlierLines = async (shopId: string | null) =>
  shopId ? await printedTextsQuery(shopId).execute() : []

/** For a shop just put in the header. Another one may be there once the database has answered, which then has its own matches. */
export async function matchRowsAgain(shopId: string | null, lists: RowLists) {
  const earlier = await earlierLines(shopId)
  changeProposal(({ header, rows }) =>
    header.shopId === shopId
      ? {
          rows: rows.map((row) =>
            row.line ? { ...proposedFields(row.line, lists, earlier), id: row.id } : row,
          ),
        }
      : {},
  )
}
