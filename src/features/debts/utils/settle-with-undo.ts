import { addTransaction, undoAdd } from '@/db/transactions'
import { debtCategory } from '@/shared/category/built-in-categories'
import { undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Named } from '@/shared/names/named'
import type { Balance } from '../logic/balance-words'
import { debtWords } from '../logic/debt-history'
import type { SettleDraft } from '../logic/settle-form'

/** A refused repayment is thrown, for the form to show and keep what was typed. */
export async function settleWithUndo(
  person: Named,
  { currency, debt }: Balance,
  draft: SettleDraft,
) {
  const repayment = await addTransaction({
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
  const words = debtWords(debt, debt > 0 ? draft.amount : -draft.amount, currency)
  const side = debt > 0 ? 'from' : 'to'
  showMessage(`${words[0]!.toUpperCase()}${words.slice(1)} ${side} ${person.name}.`, () =>
    undo(() => undoAdd(repayment)),
  )
}
