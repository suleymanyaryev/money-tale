import {
  deleteEvent,
  eventsUsesQuery,
  latestTransactionsOfEventQuery,
  mergeEvent,
  restoreEvent,
  saveEvent,
} from '@/db/events'
import type { LinkRow } from '@/db/named-lists'
import {
  deletePerson,
  latestTransactionsOfPersonQuery,
  mergePerson,
  peopleUsesQuery,
  restorePerson,
  savePerson,
} from '@/db/people'
import {
  deleteShop,
  latestTransactionsOfShopQuery,
  mergeShop,
  restoreShop,
  saveShop,
  shopsUsesQuery,
} from '@/db/shops'
import {
  deleteTag,
  latestTransactionsOfTagQuery,
  mergeTag,
  restoreTag,
  saveTag,
  tagsUsesQuery,
} from '@/db/tags'
import type { useLiveQuery } from '@/db/use-live-query'
import type { Shortcut } from '@/shared/commands/shortcut'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Entry, LatestTransaction } from '../logic/entries'
import type { EntryDraft } from '../logic/entry-form'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'
import { chooseEntry } from './choose-entry'

type Query<T> = Parameters<typeof useLiveQuery<T>>[0]

interface ListDefinition<Row extends { name: string }> {
  to: '/lists/people' | '/lists/events' | '/lists/tags' | '/lists/shops'
  /** Such as "People". */
  title: string
  /** Such as "person". */
  noun: string
  /** What the quick line marks the list with, such as `@`. */
  marker: string
  /** The key that opens the tab. */
  key: Shortcut
  usesQuery: Query<Entry>
  latestQuery: (id: string) => Query<LatestTransaction>
  save: (id: string, draft: EntryDraft) => Promise<void>
  remove: (id: string) => Promise<Row>
  merge: (
    mergedId: string,
    keepId: string,
  ) => Promise<{ row: Row; movedIds: string[]; deletedLinks?: LinkRow[] }>
  restore: (row: Row, movedIds?: string[], deletedLinks?: LinkRow[]) => Promise<void>
}

/** The list, with the actions that delete and merge an entry and offer Undo. */
function listOf<Row extends { name: string }>(definition: ListDefinition<Row>) {
  const { noun, remove, merge, restore } = definition
  const capitalised = noun.replace(/^./, (first) => first.toUpperCase())
  return {
    ...definition,
    deleteWithUndo: (id: string) =>
      attempt(`Could not delete the ${noun}`, async () => {
        const row = await remove(id)
        if (useChosenEntry.getState().chosen === id) {
          chooseEntry(undefined)
        }
        showMessage(`${capitalised} deleted.`, () => undo(() => restore(row)))
      }),
    mergeWithUndo: (mergedId: string, keepId: string, keptName: string) =>
      attempt(`Could not merge the ${noun}`, async () => {
        const { row, movedIds, deletedLinks } = await merge(mergedId, keepId)
        chooseEntry(keepId)
        useMergeSelect.setState({ entryId: undefined })
        showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
          undo(() => restore(row, movedIds, deletedLinks)),
        )
      }),
  }
}

export const lists = {
  people: listOf({
    to: '/lists/people',
    title: 'People',
    noun: 'person',
    marker: '@',
    key: 'prefix p',
    usesQuery: peopleUsesQuery,
    latestQuery: latestTransactionsOfPersonQuery,
    save: (id, { name }) => savePerson({ id, name }),
    remove: deletePerson,
    merge: mergePerson,
    restore: restorePerson,
  }),
  events: listOf({
    to: '/lists/events',
    title: 'Events',
    noun: 'event',
    marker: '^',
    key: 'prefix e',
    usesQuery: eventsUsesQuery,
    latestQuery: latestTransactionsOfEventQuery,
    save: (id, draft) => saveEvent({ id, ...draft }),
    remove: deleteEvent,
    merge: mergeEvent,
    restore: restoreEvent,
  }),
  tags: listOf({
    to: '/lists/tags',
    title: 'Tags',
    noun: 'tag',
    marker: '#',
    key: 'prefix g',
    usesQuery: tagsUsesQuery,
    latestQuery: latestTransactionsOfTagQuery,
    save: (id, { name }) => saveTag({ id, name }),
    remove: deleteTag,
    merge: mergeTag,
    restore: restoreTag,
  }),
  shops: listOf({
    to: '/lists/shops',
    title: 'Shops',
    noun: 'shop',
    marker: 'shop:',
    key: 'prefix o',
    usesQuery: shopsUsesQuery,
    latestQuery: latestTransactionsOfShopQuery,
    save: (id, { name }) => saveShop({ id, name }),
    remove: deleteShop,
    merge: mergeShop,
    restore: restoreShop,
  }),
}

/** In the order of the tabs. */
export const listTabs = [lists.people, lists.events, lists.tags, lists.shops]

export type List = (typeof listTabs)[number]
