import { forgive, undoForgive, type ForgiveDraft } from '@/db/debts'
import { calendarDate } from '@/shared/date/calendar-date'
import { unsignedAmount } from '@/shared/money/amount-text'
import { undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'

/** A refusal is thrown, for the form to show and keep what was chosen. */
export async function forgiveWithUndo(name: string, draft: Omit<ForgiveDraft, 'date'>) {
  const forgiven = await forgive({ ...draft, date: calendarDate(new Date()) })
  const amount = unsignedAmount(forgiven.debt.amount, draft.currency)
  showMessage(
    forgiven.debt.amount > 0
      ? `Forgave ${name} ${amount}. Counted as an expense.`
      : `${name} forgave you ${amount}. Counted as income.`,
    () => undo(() => undoForgive(forgiven)),
  )
}
