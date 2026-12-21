import { deleteEvent, mergeEvent, restoreEvent } from '@/db/events'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'

export const deleteEventWithUndo = (id: string) =>
  attempt('Could not delete the event', async () => {
    const row = await deleteEvent(id)
    if (useChosenEntry.getState().chosen === id) {
      useChosenEntry.setState({ chosen: undefined })
    }
    showMessage('Event deleted.', () => undo(() => restoreEvent(row)))
  })

export const mergeEventWithUndo = (mergedId: string, keepId: string, keptName: string) =>
  attempt('Could not merge the event', async () => {
    const { row, movedIds } = await mergeEvent(mergedId, keepId)
    useChosenEntry.setState({ chosen: keepId })
    useMergeSelect.setState({ entryId: undefined })
    showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
      undo(() => restoreEvent(row, movedIds)),
    )
  })
