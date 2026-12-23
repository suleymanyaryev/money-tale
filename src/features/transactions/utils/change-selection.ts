import { changeMany, undoChangeMany, type ManyChange, type Refusal } from '@/db/many-transactions'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { ChangeTexts } from '../logic/many-fields'
import { matchCount } from '../logic/matches-total'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusList } from './focus-list'
import { selectIds } from './select-rows'

/** Returns who refused. Nothing is changed then, and the keyboard stays where it is. */
export async function changeSelection(
  ids: string[],
  change: ManyChange,
  { done, already }: ChangeTexts,
) {
  const { listNumber } = useSelection.getState()
  let refusals: Refusal[] = []
  await attempt('Could not change the transactions', async () => {
    const result = await changeMany(ids, change)
    refusals = result.refusals
    if (refusals.length > 0) {
      return
    }
    // On a phone the form is over the list.
    useList.setState({ paneOpen: false })
    focusList()
    const { changed } = result
    if (changed.length === 0) {
      showMessage(already)
      return
    }
    const count = matchCount(changed.map(({ after }) => ({ transferId: after.row.transfer_id })))
    const noun = count === 1 ? 'transaction' : 'transactions'
    showMessage(`${done} ${count.toLocaleString('en-US')} ${noun}.`, () =>
      undo(async () => {
        await undoChangeMany(changed)
        // In another list these rows may not show, and what does not show is never selected.
        if (useSelection.getState().listNumber === listNumber) {
          selectIds(ids)
        }
      }),
    )
  })
  return refusals
}
