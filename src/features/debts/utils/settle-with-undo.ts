import { addTransaction, deleteTransaction } from '@/db/transactions'
import { debtCategory } from '@/shared/category/built-in-categories'
import { unsignedAmount } from '@/shared/money/amount-text'
import { undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Balance } from '../logic/balance-words'
import type { SettleDraft } from '../logic/settle-form'

/** A refused repayment is thrown, for the form to show and keep what was typed. */
export async function settleWithUndo(
  person: { id: string; name: string },
  { currency, debt }: Balance,
  draft: SettleDraft,
) {
  const { id } = await addTransaction({
    ...draft,
    direction: debt > 0 ? 'in' : 'out',
    categoryId: debtCategory.id,
    personIds: [person.id],
    itemId: null,
    eventId: null,
    shopId: null,
    tagIds: [],
    toFinish: false,
  })
  const paid = unsignedAmount(draft.amount, currency)
  showMessage(
    debt > 0 ? `Got back ${paid} from ${person.name}.` : `Paid back ${paid} to ${person.name}.`,
    () =>
      undo(async () => {
        await deleteTransaction(id)
      }),
  )
}
