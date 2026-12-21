import { latestTransactionsOfPersonQuery, peopleUsesQuery, savePerson } from '@/db/people'
import { ListTab } from '../components/list-tab'
import { deletePersonWithUndo, mergePersonWithUndo } from '../utils/person-actions'

export function PeoplePage() {
  return (
    <ListTab
      title="People"
      noun="person"
      marker="@"
      usesQuery={peopleUsesQuery}
      latestQuery={latestTransactionsOfPersonQuery}
      onSave={(id, { name }) => savePerson({ id, name })}
      onMerge={mergePersonWithUndo}
      onDelete={deletePersonWithUndo}
    />
  )
}
