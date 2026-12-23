import { changeMany, undoChangeMany, type ManyChange, type Refusal } from '@/db/many-transactions'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusList } from './focus-list'
import { selectIds } from './select-rows'

/** Returns who refused. Nothing is changed then, and the keyboard stays where it is. */
export async function changeSelection(ids: string[], change: ManyChange) {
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
      showMessage('They have this category already.')
      return
    }
    const noun = changed.length === 1 ? 'transaction' : 'transactions'
    showMessage(`Category changed on ${changed.length.toLocaleString('en-US')} ${noun}.`, () =>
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
