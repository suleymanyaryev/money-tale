import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { allCommands, useCommandStore } from '@/shared/commands/commands'
import { useReportsCommands } from './commands'

const route = vi.hoisted(() => ({ pathname: '/reports', search: {} }))
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: { location: typeof route }) => unknown }) =>
    select({ location: route }),
}))

beforeEach(() => {
  route.pathname = '/reports'
  route.search = {}
  useCommandStore.setState({ groups: new Map(), armed: false })
})
afterEach(cleanup)

const steps = () => {
  renderHook(() => useReportsCommands())
  return allCommands(useCommandStore.getState().groups).map(({ title, shortcut, usable }) => ({
    title,
    shortcut,
    usable,
  }))
}
const both = (usable: boolean) => [
  { title: 'Reports: previous month or year', shortcut: 'prefix [', usable },
  { title: 'Reports: next month or year', shortcut: 'prefix ]', usable },
]

it.each([{}, { month: '2026-11' }, { span: 'year' }])(
  'steps the month or the year of a report at %j',
  (search) => {
    route.search = search
    expect(steps()).toEqual(both(true))
  },
)

it('has nothing to step to in all time', () => {
  route.search = { span: 'all' }
  expect(steps()).toEqual(both(false))
})

it('is listed on other pages, where it cannot be used', () => {
  route.pathname = '/'
  expect(steps()).toEqual(both(false))
})
