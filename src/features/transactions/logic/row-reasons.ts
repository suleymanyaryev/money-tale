import { formatAmount } from '@/shared/money/money'
import { amountOfPrice } from '@/shared/quantity/quantity'
import { readPrintedAmount, readPrintedQuantity } from '@/shared/receipt-reading/printed-numbers'
import type { PrintedLine } from '@/shared/receipt-reading/reading'
import type { CellChange, GridField } from './cell-value'

/** `refund` is `!refund` in the More cell. */
type EditedCell = GridField | 'refund'

/** Why a proposed row needs a look. */
export interface Reason {
  text: string
  /** An edit of any of them takes the reason away. */
  about: EditedCell[]
}

export const noItem: Reason = { text: 'No item could be proposed.', about: ['item'] }
export const noEarlierMatch: Reason = { text: 'No earlier match.', about: ['item'] }
export const newItem: Reason = { text: 'The item is new.', about: ['item'] }
export const nearMatch = (earlier: string): Reason => ({
  text: `Only a near match: “${earlier}”.`,
  about: ['item'],
})
export const partOfEarlier = (cell: 'item' | 'category' | 'unit'): Reason => ({
  text: 'Only a part of the earlier row could be used.',
  about: [cell],
})
export const unknownUnit = (printed: string): Reason => ({
  text: `“${printed}” is none of your units.`,
  about: ['unit'],
})

/** `words` name what was read. */
export const doubtText = (words: string) => `The reader was not sure of the ${words}.`

/** By the names of the fields that the reader is asked for. */
const doubts: Record<string, Reason> = Object.fromEntries(
  (
    [
      ['printed_text', 'printed text', ['item']],
      ['quantity', 'quantity', ['qty']],
      ['unit', 'unit', ['unit']],
      // It has no cell of its own. The quantity cell takes it as in "2 pack (40 item)".
      ['size', 'size', ['unit', 'qty']],
      ['unit_price', 'unit price', ['qty', 'amount']],
      ['amount', 'amount', ['amount']],
      ['discount', 'discount', ['amount', 'more']],
    ] satisfies [string, string, EditedCell[]][]
  ).map(([field, words, about]) => [field, { text: doubtText(words), about }]),
)

// Every currency has two decimals, and the wallet may still change.
const amountText = (minor: number) => formatAmount(minor, 'TMT')

/** What the printed numbers of the line, and the doubts of the reader, give. */
export function reasonsOfNumbers(line: PrintedLine): Reason[] {
  const quantity = readPrintedQuantity(line.quantity ?? '')
  const unitPrice = readPrintedAmount(line.unit_price ?? '')
  const amount = readPrintedAmount(line.amount)
  const reasons: Reason[] = []
  if (quantity && unitPrice !== null && amount !== null) {
    const product = amountOfPrice(Math.abs(unitPrice), Math.abs(quantity))
    const printed = Math.abs(amount)
    if (Math.abs(product - printed) > 1) {
      reasons.push({
        text: `Quantity times unit price is ${amountText(product)}, but ${amountText(printed)} is printed.`,
        about: ['qty', 'amount'],
      })
    }
  }
  if ([quantity, unitPrice, amount].some((value) => value !== null && value < 0)) {
    reasons.push({
      text: 'Printed with a minus: type !refund in More, or delete the row.',
      about: ['qty', 'amount', 'refund'],
    })
  }
  return [...reasons, ...new Set(line.unsure)].flatMap((reason) =>
    typeof reason === 'string' ? (doubts[reason] ?? []) : reason,
  )
}

/** The cell that was edited, and those that a value typed in it belongs to, as in `2 kg *15`. */
export function reasonsLeft(
  reasons: Reason[],
  field: string,
  change: CellChange,
  unitFilled: boolean,
) {
  const edited = new Set([
    field,
    change.quantity !== undefined && 'qty',
    change.unitId !== undefined && !unitFilled && 'unit',
    change.amount !== undefined && 'amount',
    change.categoryId !== undefined && 'category',
    change.refund && 'refund',
  ])
  return reasons.filter(({ about }) => about.every((cell) => !edited.has(cell)))
}
