import { changeMany, undoChangeMany, type ManyChange, type Refusal } from '@/db/many-transactions'
import type { WithNewNames } from '@/db/new-names'
import { countText } from '@/shared/lib/count-text'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { ChangeTexts } from '../logic/many-fields'
import { matchCount } from '../logic/matches-total'
import { createdSentence } from '../logic/typed-name'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusList } from './focus-list'
import { unlessInProgress } from './in-progress'
import { bringSelectionBack } from './select-rows'

/** Returns who refused. Nothing is changed then, and the keyboard stays where it is. */
export async function changeSelection(
  ids: string[],
  change: ManyChange & WithNewNames,
  texts: ChangeTexts,
) {
  let refusals: Refusal[] = []
  await unlessInProgress(ids, () =>
    attempt('Could not change the transactions', async () => {
      refusals = await changeWithUndo(ids, change, texts)
    }),
  )
  return refusals
}

async function changeWithUndo(
  ids: string[],
  change: ManyChange & WithNewNames,
  { done, already }: ChangeTexts,
) {
  const { listNumber } = useSelection.getState()
  const { refusals, changed } = await changeMany(ids, change)
  if (refusals.length > 0) {
    return refusals
  }
  // On a phone the form is over the list.
  useList.setState({ paneOpen: false })
  focusList()
  if (changed.length === 0) {
    showMessage(already)
    return []
  }
  const count = matchCount(changed.map(({ after }) => ({ transferId: after.row.transfer_id })))
  const noun = count === 1 ? 'transaction' : 'transactions'
  const said = [`${done} ${countText(count)} ${noun}.`, createdSentence([change])]
  showMessage(said.filter(Boolean).join(' '), () =>
    undo(async () => {
      await undoChangeMany(changed)
      if (useSelection.getState().listNumber === listNumber) {
        bringSelectionBack(
          ids,
          changed.map(({ after }) => after.row.id),
        )
      }
    }),
  )
  return []
}
