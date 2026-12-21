import { latestTransactionsOfTagQuery, saveTag, tagsUsesQuery } from '@/db/tags'
import { ListTab } from '../components/list-tab'
import { deleteTagWithUndo, mergeTagWithUndo } from '../utils/tag-actions'

export function TagsPage() {
  return (
    <ListTab
      title="Tags"
      noun="tag"
      marker="#"
      usesQuery={tagsUsesQuery}
      latestQuery={latestTransactionsOfTagQuery}
      onSave={(id, { name }) => saveTag({ id, name })}
      onMerge={mergeTagWithUndo}
      onDelete={deleteTagWithUndo}
    />
  )
}
