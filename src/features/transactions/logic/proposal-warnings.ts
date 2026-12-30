import { readPrintedAmount } from '@/shared/receipt-reading/printed-numbers'
import type { Reading } from '@/shared/receipt-reading/reading'
import type { CellChange } from './cell-value'
import type { ProposalHeader, ProposalRow } from './proposal'

/** The fields of the header that the reader is asked for, by its names of them. */
const readFields = [
  { name: 'shop', field: 'shop name', key: 'shopId' },
  { name: 'date', field: 'date', key: 'date' },
  { name: 'total', field: 'printed total', key: 'printedTotal' },
] as const

type ReadField = (typeof readFields)[number]['field']

/** What the reader read that is in no row. None of it is saved. */
export interface ProposalWarnings {
  /** On the whole receipt, as printed. */
  discount: string | undefined
  /** Word for word. */
  unplaced: string[]
  /** The fields of the header that the reader was not sure of. */
  doubts: ReadField[]
}

export interface Proposal {
  header: ProposalHeader
  rows: ProposalRow[]
  warnings: ProposalWarnings
}

export const proposalWarnings = ({
  receipt_discount,
  unplaced,
  unsure,
}: Reading): ProposalWarnings => ({
  discount:
    receipt_discount?.trim() && readPrintedAmount(receipt_discount) !== 0
      ? receipt_discount
      : undefined,
  unplaced: unplaced.filter((line) => line.trim()),
  doubts: readFields.filter(({ name }) => unsure.includes(name)).map(({ field }) => field),
})

export const doubtsLeft = (doubts: ReadField[], change: CellChange) =>
  doubts.filter((doubt) =>
    readFields.some(({ field, key }) => field === doubt && change[key] === undefined),
  )

/** As the total check takes the saved lines of a receipt, with the sign that Accept will give them. */
export const linesOfProposal = (
  header: Pick<ProposalHeader, 'walletId'>,
  rows: Pick<ProposalRow, 'walletId' | 'amount' | 'categoryId' | 'refund'>[],
  categories: { id: string; kind: 'expense' | 'income' | null }[],
) =>
  rows.map(({ walletId = header.walletId, amount, categoryId, refund }) => {
    const isMoneyIn = refund || categories.find(({ id }) => id === categoryId)?.kind === 'income'
    return { walletId, amount: isMoneyIn ? (amount ?? 0) : 0 - (amount ?? 0) }
  })
