import { eventsUsesQuery, latestTransactionsOfEventQuery, saveEvent } from '@/db/events'
import { ListTab } from '../components/list-tab'
import { deleteEventWithUndo, mergeEventWithUndo } from '../utils/event-actions'

export function EventsPage() {
  return (
    <ListTab
      title="Events"
      noun="event"
      marker="^"
      usesQuery={eventsUsesQuery}
      latestQuery={latestTransactionsOfEventQuery}
      onSave={(id, draft) => saveEvent({ id, ...draft })}
      onMerge={mergeEventWithUndo}
      onDelete={deleteEventWithUndo}
    />
  )
}
