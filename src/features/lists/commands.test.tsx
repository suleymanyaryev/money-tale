import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allCommands,
  prefixCommands,
  useCommandStore,
  usableCommands,
} from '@/shared/commands/commands'
import { useMergeRequest } from '@/shared/panes/merge-request'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useListsCommands } from './commands'
import { useChosenEntry } from './stores/chosen-entry'

const route = vi.hoisted(() => ({ pathname: '/lists/people', navigate: vi.fn() }))
const stored = vi.hoisted(() => ({ people: [] as unknown[] }))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => route.navigate,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown
  }) => select({ location: { pathname: route.pathname } }),
}))
vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.people }))
const deletePerson = vi.hoisted(() => vi.fn())
vi.mock('@/db/people', () => ({
  peopleUsesQuery: {},
  latestTransactionsOfPersonQuery: vi.fn(),
  savePerson: vi.fn(),
  deletePerson,
  mergePerson: vi.fn(),
  restorePerson: vi.fn(),
}))
const deleteEvent = vi.hoisted(() => vi.fn())
vi.mock('@/db/events', () => ({
  eventsUsesQuery: {},
  latestTransactionsOfEventQuery: vi.fn(),
  saveEvent: vi.fn(),
  deleteEvent,
  mergeEvent: vi.fn(),
  restoreEvent: vi.fn(),
}))
vi.mock('@/db/tags', () => ({
  tagsUsesQuery: {},
  latestTransactionsOfTagQuery: vi.fn(),
  saveTag: vi.fn(),
  deleteTag: vi.fn(),
  mergeTag: vi.fn(),
  restoreTag: vi.fn(),
}))
vi.mock('@/db/shops', () => ({
  shopsUsesQuery: {},
  latestTransactionsOfShopQuery: vi.fn(),
  saveShop: vi.fn(),
  deleteShop: vi.fn(),
  mergeShop: vi.fn(),
  restoreShop: vi.fn(),
}))

const deleteUnit = vi.hoisted(() => vi.fn())
vi.mock('@/db/units', () => ({
  unitsUsesQuery: {},
  latestTransactionsOfUnitQuery: vi.fn(),
  saveUnit: vi.fn(),
  deleteUnit,
  mergeUnit: vi.fn(),
  restoreUnit: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/lists/people'
  route.navigate.mockReset()
  stored.people = [
    { id: 'wife', name: 'Wife', uses: 3, inHeader: 0 },
    { id: 'mom', name: 'Mom', uses: 0, inHeader: 0 },
  ]
  deletePerson.mockReset().mockResolvedValue({ id: 'mom', name: 'Mom' })
  useUndoStore.setState({ message: undefined })
  useMergeRequest.setState({ rowId: undefined, requests: 0 })
  useChosenEntry.setState({ chosen: undefined })
})

const find = (title: string) => {
  renderHook(() => useListsCommands())
  return usableCommands(useCommandStore.getState().groups).find(
    (command) => command.title === title,
  )
}
const keyWorksOn = (path: string, title: string) =>
  prefixCommands(useCommandStore.getState().groups, path, undefined).some(
    (command) => command.title === title,
  )

it.each([
  ['People', 'p', '/lists/people'],
  ['Events', 'e', '/lists/events'],
  ['Tags', 'g', '/lists/tags'],
  ['Shops', 'o', '/lists/shops'],
  ['Units', 'n', '/lists/units'],
])(
  'opens the %s tab from any page, with the prefix and %s only on the Lists pages',
  (title, key, to) => {
    route.pathname = '/settings'
    const anywhere = find(title)
    expect(anywhere?.shortcut).toBe(`prefix ${key}`)
    anywhere?.run()
    expect(route.navigate).toHaveBeenCalledWith({ to })
    expect(keyWorksOn('/settings', title)).toBe(false)
    expect(keyWorksOn('/lists', title)).toBe(true)
    expect(keyWorksOn('/lists/shops', title)).toBe(true)
  },
)

const paneKeysIn = (pane: string) =>
  prefixCommands(useCommandStore.getState().groups, '/lists/people', pane)
    .filter(({ panes }) => panes)
    .map(({ title }) => title)

it('has Merge and Delete as keys of the list and of the form alone', () => {
  useChosenEntry.setState({ chosen: 'mom' })
  renderHook(() => useListsCommands())
  expect(paneKeysIn('list')).toEqual(['Merge person', 'Delete person'])
  expect(paneKeysIn('form')).toEqual(['Merge person', 'Delete person'])
  expect(paneKeysIn('other')).toEqual([])
})

it('opens the Merge into select of the chosen person with Merge person', () => {
  useChosenEntry.setState({ chosen: 'wife' })
  const command = find('Merge person')
  expect(command).toMatchObject({ shortcut: 'prefix m', shortcutPage: '/lists' })
  command?.run()
  expect(useMergeRequest.getState().rowId).toBe('wife')
})

it('deletes a person no transaction uses with Delete person, and offers Undo', async () => {
  useChosenEntry.setState({ chosen: 'mom' })
  const command = find('Delete person')
  expect(command).toMatchObject({ shortcut: 'prefix x', shortcutPage: '/lists' })
  command?.run()
  expect(deletePerson).toHaveBeenCalledWith('mom')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Person deleted.'))
})

it('does not offer Delete for a person a transaction uses, but still Merge', () => {
  useChosenEntry.setState({ chosen: 'wife' })
  expect(find('Delete person')).toBeUndefined()
  expect(find('Merge person')).toBeDefined()
})

it('does not offer Delete for a person that only a receipt header uses', () => {
  stored.people = [{ id: 'mom', name: 'Mom', uses: 0, inHeader: 1 }]
  useChosenEntry.setState({ chosen: 'mom' })
  expect(find('Delete person')).toBeUndefined()
})

it('does not offer Merge when there is no other person to merge into', () => {
  stored.people = [{ id: 'mom', name: 'Mom', uses: 0, inHeader: 0 }]
  useChosenEntry.setState({ chosen: 'mom' })
  expect(find('Merge person')).toBeUndefined()
  expect(find('Delete person')).toBeDefined()
})

it.each([undefined, 'gone'])('offers neither while the chosen person is %s', (chosen) => {
  useChosenEntry.setState({ chosen })
  expect(find('Merge person')).toBeUndefined()
  expect(find('Delete person')).toBeUndefined()
})

it('offers neither on other pages', () => {
  route.pathname = '/settings'
  useChosenEntry.setState({ chosen: 'mom' })
  expect(find('Merge person')).toBeUndefined()
  expect(find('Delete person')).toBeUndefined()
})

describe('on another tab', () => {
  beforeEach(() => {
    route.pathname = '/lists/events'
    stored.people = [
      { id: 'ram', name: 'Ramadan', uses: 3, inHeader: 0 },
      { id: 'wed', name: 'Wedding', uses: 0, inHeader: 0 },
    ]
    deleteEvent.mockReset().mockResolvedValue({ id: 'wed', name: 'Wedding' })
  })

  it('offers Merge event and Delete event for the chosen event only', async () => {
    useChosenEntry.setState({ chosen: 'wed' })
    expect(find('Merge person')).toBeUndefined()
    expect(find('Delete person')).toBeUndefined()
    cleanup()

    find('Merge event')?.run()
    expect(useMergeRequest.getState().rowId).toBe('wed')
    cleanup()

    find('Delete event')?.run()
    expect(deleteEvent).toHaveBeenCalledWith('wed')
    await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Event deleted.'))
  })

  it('does not offer Delete event for an event a transaction uses', () => {
    useChosenEntry.setState({ chosen: 'ram' })
    expect(find('Delete event')).toBeUndefined()
    expect(find('Merge event')).toBeDefined()
  })
})

describe('on the Units tab', () => {
  beforeEach(() => {
    route.pathname = '/lists/units'
    stored.people = [
      { id: 'kg', name: 'kg', uses: 0, builtIn: 1 },
      { id: 'g', name: 'g', uses: 0, builtIn: 1 },
      { id: 'pack', name: 'pack', uses: 0, builtIn: 0 },
    ]
  })

  it('offers nothing for a measure', () => {
    useChosenEntry.setState({ chosen: 'kg' })
    expect(find('Merge unit')).toBeUndefined()
    expect(find('Delete unit')).toBeUndefined()
  })

  it('offers no merge for the only counted unit, but Delete', () => {
    useChosenEntry.setState({ chosen: 'pack' })
    expect(find('Merge unit')).toBeUndefined()
    find('Delete unit')?.run()
    expect(deleteUnit).toHaveBeenCalledWith('pack')
  })
})

it.each([
  ['Lists: previous tab', '[', '/lists/events', '/lists/people'],
  ['Lists: previous tab', '[', '/lists/people', '/lists/units'],
  ['Lists: next tab', ']', '/lists/people', '/lists/events'],
  ['Lists: next tab', ']', '/lists/units', '/lists/people'],
])('has %s on prefix %s, from %s to %s', (title, key, from, to) => {
  route.pathname = from
  const command = find(title)
  expect(command).toMatchObject({ shortcut: `prefix ${key}`, shortcutPage: '/lists' })
  command?.run()
  expect(route.navigate).toHaveBeenCalledWith({ to })
})

it('lists every key of the page on other pages too', () => {
  route.pathname = '/settings'
  renderHook(() => useListsCommands())
  const keys = allCommands(useCommandStore.getState().groups).map(({ shortcut }) => shortcut)
  expect(keys).toEqual(['p', 'e', 'g', 'o', 'n', '[', ']', 'm', 'x'].map((key) => `prefix ${key}`))
})
