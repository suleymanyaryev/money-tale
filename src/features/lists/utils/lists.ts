import {
  deleteEvent,
  eventsUsesQuery,
  latestTransactionsOfEventQuery,
  mergeEvent,
  restoreEvent,
  saveEvent,
} from '@/db/events'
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
import {
  deleteUnit,
  latestTransactionsOfUnitQuery,
  mergeUnit,
  restoreUnit,
  saveUnit,
  unitsUsesQuery,
} from '@/db/units'
import type { useLiveQuery } from '@/db/use-live-query'
import type { Shortcut } from '@/shared/commands/shortcut'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Entry, LatestTransaction } from '../logic/entries'
import {
  checkEntryForm,
  checkUnitForm,
  type EntryDraft,
  type EntryFormResult,
  type EntryValues,
} from '../logic/entry-form'
import { useChosenEntry } from '../stores/chosen-entry'
import { useMergeSelect } from '../stores/merge-select'
import { chooseEntry } from './choose-entry'

type Query<T> = Parameters<typeof useLiveQuery<T>>[0]

/** `Move` is what the database needs to undo a merge. */
interface ListDefinition<Row extends { name: string }, Move> {
  to: '/lists/people' | '/lists/events' | '/lists/tags' | '/lists/shops' | '/lists/units'
  /** Such as "People". */
  title: string
  /** Such as "person". */
  noun: string
  /** What the quick line marks the list with, such as `@`. Empty for units, which follow a number. */
  marker: string
  /** The key that opens the tab. */
  key: Shortcut
  usesQuery: Query<Entry>
  latestQuery: (id: string) => Query<LatestTransaction>
  check: (values: EntryValues) => EntryFormResult
  save: (id: string, draft: EntryDraft) => Promise<void>
  remove: (id: string) => Promise<Row>
  merge: (mergedId: string, keepId: string) => Promise<{ row: Row; moved: Move }>
  restore: (row: Row, moved?: Move) => Promise<void>
}

/** The list, with the actions that delete and merge an entry and offer Undo. */
function listOf<Row extends { name: string }, Move>(definition: ListDefinition<Row, Move>) {
  const { noun, remove, merge, restore } = definition
  const capitalised = noun.replace(/^./, (first) => first.toUpperCase())
  return {
    ...definition,
    commandId: `lists-${definition.title.toLowerCase()}`,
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
        const { row, moved } = await merge(mergedId, keepId)
        chooseEntry(keepId)
        useMergeSelect.setState({ entryId: undefined })
        showMessage(`“${row.name}” merged into “${keptName}”.`, () =>
          undo(() => restore(row, moved)),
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
    check: checkEntryForm,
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
    check: checkEntryForm,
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
    check: checkEntryForm,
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
    check: checkEntryForm,
    save: (id, { name }) => saveShop({ id, name }),
    remove: deleteShop,
    merge: mergeShop,
    restore: restoreShop,
  }),
  units: listOf({
    to: '/lists/units',
    title: 'Units',
    noun: 'unit',
    marker: '',
    // u is Undo on every page.
    key: 'prefix n',
    usesQuery: unitsUsesQuery,
    latestQuery: latestTransactionsOfUnitQuery,
    check: checkUnitForm,
    save: (id, { name }) => saveUnit({ id, name }),
    remove: deleteUnit,
    merge: mergeUnit,
    restore: restoreUnit,
  }),
}

/** In the order of the tabs. */
export const listTabs = [lists.people, lists.events, lists.tags, lists.shops, lists.units]

export type List = (typeof listTabs)[number]
