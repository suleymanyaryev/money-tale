import { deletePerson, mergePerson, restorePerson } from '@/db/people'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'

export const deletePersonWithUndo = (id: string) =>
  attempt('Could not delete the person', async () => {
    const row = await deletePerson(id)
    if (useChosenEntry.getState().chosen === id) {
      useChosenEntry.setState({ chosen: undefined })
    }
    showMessage('Person deleted.', () => undo(() => restorePerson(row)))
  })

export const mergePersonWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the person', async () => {
    const { row, movedLinkIds, deletedLinks } = await mergePerson(mergedId, keepId)
    useChosenEntry.setState({ chosen: keepId })
    useMergeSelect.setState({ entryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restorePerson(row, movedLinkIds, deletedLinks)),
    )
  })
