import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useListsCommands } from './commands'
import { useChosenEntry } from './stores/chosen-entry'
import { useMergeSelect } from './stores/merge-select'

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
  deletePerson,
  mergePerson: vi.fn(),
  restorePerson: vi.fn(),
}))

afterEach(cleanup)

beforeEach(() => {
  route.pathname = '/lists/people'
  route.navigate.mockReset()
  stored.people = [
    { id: 'wife', name: 'Wife', uses: 3 },
    { id: 'mom', name: 'Mom', uses: 0 },
  ]
  deletePerson.mockReset().mockResolvedValue({ id: 'mom', name: 'Mom' })
  useUndoStore.setState({ message: undefined })
  useMergeSelect.setState({ entryId: undefined, focusRequest: 0 })
  useChosenEntry.setState({ chosen: undefined })
})

const find = (title: string) => {
  renderHook(() => useListsCommands())
  return allCommands(useCommandStore.getState().groups).find((command) => command.title === title)
}

it('opens the People tab from any page, with p only on the Lists pages', () => {
  route.pathname = '/settings'
  const anywhere = find('People')
  expect(anywhere?.shortcut).toBeUndefined()
  anywhere?.run()
  expect(route.navigate).toHaveBeenCalledWith({ to: '/lists/people' })
  cleanup()

  route.pathname = '/lists/people'
  expect(find('People')).toMatchObject({ shortcut: 'p' })
})

it('opens the Merge into select of the chosen person with Merge person', () => {
  useChosenEntry.setState({ chosen: 'wife' })
  const command = find('Merge person')
  expect(command?.shortcut).toBeUndefined()
  command?.run()
  expect(useMergeSelect.getState().entryId).toBe('wife')
})

it('deletes a person no transaction uses with Delete person, and offers Undo', async () => {
  useChosenEntry.setState({ chosen: 'mom' })
  find('Delete person')?.run()
  expect(deletePerson).toHaveBeenCalledWith('mom')
  await vi.waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Person deleted.'))
})

it('does not offer Delete for a person a transaction uses, but still Merge', () => {
  useChosenEntry.setState({ chosen: 'wife' })
  expect(find('Delete person')).toBeUndefined()
  expect(find('Merge person')).toBeDefined()
})

it('does not offer Merge when there is no other person to merge into', () => {
  stored.people = [{ id: 'mom', name: 'Mom', uses: 0 }]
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
