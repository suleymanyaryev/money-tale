import { deleteTag, mergeTag, restoreTag } from '@/db/tags'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'

export const deleteTagWithUndo = (id: string) =>
  attempt('Could not delete the tag', async () => {
    const row = await deleteTag(id)
    if (useChosenEntry.getState().chosen === id) {
      useChosenEntry.setState({ chosen: undefined })
    }
    showMessage('Tag deleted.', () => undo(() => restoreTag(row)))
  })

export const mergeTagWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the tag', async () => {
    const { row, movedLinkIds, deletedLinks } = await mergeTag(mergedId, keepId)
    useChosenEntry.setState({ chosen: keepId })
    useMergeSelect.setState({ entryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreTag(row, movedLinkIds, deletedLinks)),
    )
  })
