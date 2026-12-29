import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useShortcutListener } from '@/shared/commands/commands'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { useUndoStore } from '@/shared/undo/undo-store'
import type { Entry } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { useListsCommands } from '../commands'
import { PeoplePage } from './people-page'
import { describeMergeInto } from './test-merge-into'
import { offered, pick } from '@/shared/ui/test-pick'

// The live queries need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({
  people: undefined as unknown[] | undefined,
  /** An id set to undefined has not been answered yet. */
  latest: new Map<string, unknown[] | undefined>(),
  balances: [] as unknown[],
  debts: new Map<string, unknown[]>(),
}))
// A tab page loads the database modules of every list, which need a database to load.
vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: { latestOf?: string; debtsOf?: string }) => {
    if (query === debtBalancesQuery) {
      return stored.balances
    }
    if (query.debtsOf !== undefined) {
      return stored.debts.get(query.debtsOf) ?? []
    }
    if (query.latestOf === undefined) {
      return stored.people
    }
    return stored.latest.has(query.latestOf) ? stored.latest.get(query.latestOf) : []
  },
}))
const debtBalancesQuery = vi.hoisted(() => ({}))
vi.mock('@/db/debts', () => ({
  debtBalancesQuery,
  debtTransactionsQuery: (debtsOf: string) => ({ debtsOf }),
}))
const search = vi.hoisted((): { person?: string } => ({}))
vi.mock('@tanstack/react-router', () => ({
  useSearch: () => search,
  useNavigate: () => vi.fn(),
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: '/lists/people' } }),
  Link: ({ to, tabIndex, children }: { to: string; tabIndex: number; children: ReactNode }) => (
    <a href={to} tabIndex={tabIndex}>
      {children}
    </a>
  ),
}))
const savePerson = vi.hoisted(() => vi.fn())
const mergePerson = vi.hoisted(() => vi.fn())
const deletePerson = vi.hoisted(() => vi.fn())
const restorePerson = vi.hoisted(() => vi.fn())
vi.mock('@/db/people', () => ({
  peopleUsesQuery: {},
  latestTransactionsOfPersonQuery: (latestOf: string) => ({ latestOf }),
  savePerson,
  mergePerson,
  deletePerson,
  restorePerson,
}))

const person = (id: string, name: string, uses = 0, inHeader = 0): Entry => ({
  id,
  name,
  uses,
  inHeader,
})

beforeEach(() => {
  stored.people = [
    person('wife', 'Wife', 3),
    person('son', 'My son', 1),
    person('mom', 'Mom'),
    person('mother', 'Mother', 2),
  ]
  stored.latest = new Map([
    [
      'wife',
      [
        { id: 't1', date: '2026-12-05', amount: -2000, currency: 'TMT', label: 'Chocolate' },
        { id: 't2', date: '2026-11-30', amount: 150_000, currency: 'USD', label: null },
      ],
    ],
  ])
  delete search.person
  stored.balances = []
  stored.debts = new Map()
  useChosenEntry.setState({ chosen: undefined })
  useUndoStore.setState({ message: undefined })
  savePerson.mockReset().mockResolvedValue(undefined)
  mergePerson.mockReset()
  deletePerson.mockReset()
  restorePerson.mockReset().mockResolvedValue(undefined)
})
afterEach(cleanup)

const rows = () =>
  screen
    .queryAllByRole('button')
    .filter((button) => button.hasAttribute('aria-pressed'))
    .map((button) => button.textContent)
const pane = () => screen.getByRole('region', { name: 'Person' })
const expectKept = (reason: string) => {
  const button = within(pane()).getByRole<HTMLButtonElement>('button', { name: 'Delete' })
  expect(button.disabled).toBe(true)
  expect(button.getAttribute('aria-describedby')).toBe(within(pane()).getByText(reason).id)
}
const message = () => useUndoStore.getState().message
// A row's name is the person followed by the number of transactions.
const entry = (label: string) =>
  screen.getByRole('button', { name: new RegExp(String.raw`^${label}\s*\d+$`) })
const choose = (user: ReturnType<typeof userEvent.setup>, label: string) => user.click(entry(label))

describe('the list', () => {
  it('shows only the title and the tabs until the database has answered', () => {
    stored.people = undefined
    const { container } = render(<PeoplePage />)
    expect(container.textContent).toBe('ListsPeopleEventsTagsShopsUnits')
  })

  it('shows each person as typed in the quick line, with the number of transactions', () => {
    render(<PeoplePage />)
    expect(rows()).toEqual(['@Mom0', '@Mother2', '@My_son1', '@Wife3'])
  })

  it('says new people come from the quick line, and has no Add button', () => {
    render(<PeoplePage />)
    expect(screen.getByText(/New ones come from the quick line/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /add|new/i })).toBeNull()
  })

  it('says where people come from when there are none', () => {
    stored.people = []
    render(<PeoplePage />)
    expect(screen.getByText('No people yet')).toBeTruthy()
  })

  it('shows the person of a click in the pane, and Up and Down choose', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mother')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Mother')

    await user.keyboard('{ArrowDown}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'My son')
    expect(entry('@My_son').matches(':focus')).toBe(true)
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}')
    expect(within(pane()).getByLabelText('Name')).toHaveProperty('value', 'Mom')
  })

  it('asks to choose a person while none is chosen, and not for one deleted in another tab', () => {
    useChosenEntry.setState({ chosen: 'gone' })
    render(<PeoplePage />)
    expect(screen.getByText('Choose a person.')).toBeTruthy()
  })
})

it('leaves nothing chosen when the page goes, as when the tab changes', async () => {
  const user = userEvent.setup()
  const { unmount } = render(<PeoplePage />)
  await choose(user, '@Wife')
  unmount()
  expect(useChosenEntry.getState().chosen).toBeUndefined()
})

it('starts with the person of the URL, also in strict mode, until another is chosen', async () => {
  search.person = 'wife'
  const user = userEvent.setup()
  render(<PeoplePage />, { wrapper: StrictMode })
  expect(within(pane()).getByRole('heading', { name: 'Wife' })).toBeTruthy()
  await choose(user, '@Mom')
  expect(within(pane()).getByRole('heading', { name: 'Mom' })).toBeTruthy()
})

const debtLink = () => within(pane()).queryByRole('link')

describe('the debts of a person', () => {
  it('are not mentioned for a person with no debt transaction', () => {
    useChosenEntry.setState({ chosen: 'wife' })
    render(<PeoplePage />)
    expect(debtLink()).toBeNull()
    expect(within(pane()).queryByText('Nothing owed')).toBeNull()
  })

  it('are a line per balance that links to the Debts page', () => {
    stored.debts = new Map([['wife', [{ id: 't1' }, { id: 't2' }]]])
    stored.balances = [
      { personId: 'wife', name: 'Wife', currency: 'TMT', debt: 5000 },
      { personId: 'son', name: 'My son', currency: 'TMT', debt: 700 },
      { personId: 'wife', name: 'Wife', currency: 'USD', debt: -2000 },
    ]
    useChosenEntry.setState({ chosen: 'wife' })
    render(<PeoplePage />)

    expect(debtLink()?.textContent).toBe('owes you 50.00 TMTyou owe 20.00 USD')
    expect(debtLink()?.getAttribute('href')).toBe('/debts')
  })
})

describe('the latest transactions', () => {
  it('show only their heading until they are read', () => {
    stored.latest = new Map([['mom', undefined]])
    useChosenEntry.setState({ chosen: 'mom' })
    render(<PeoplePage />)

    expect(within(pane()).getByRole('heading', { name: 'Latest transactions' })).toBeTruthy()
    expect(within(pane()).queryByText(/^None/)).toBeNull()
  })

  it('shows what each was for, its date and its signed amount in its currency', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')

    const list = within(pane()).getByRole('list', { name: 'Latest transactions' })
    const [first, second] = within(list).getAllByRole('listitem')
    expect(first!.textContent).toBe('Chocolate5 Dec 2026−20.00 TMT')
    expect(second!.textContent).toBe('No category30 Nov 20261,500.00 USD')
  })

  it('says a person nothing uses can be deleted', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    expect(within(pane()).getByText('None, so it can be deleted')).toBeTruthy()
  })
})

describe('renaming', () => {
  it('saves the trimmed name under the person id', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')
    await user.clear(within(pane()).getByLabelText('Name'))
    await user.type(within(pane()).getByLabelText('Name'), ' My wife{Enter}')

    expect(savePerson).toHaveBeenCalledWith({ id: 'wife', name: 'My wife' })
  })

  it('asks for a name and does not save an empty one', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')
    await user.clear(within(pane()).getByLabelText('Name'))
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Type a name.')).toBeTruthy()
    expect(savePerson).not.toHaveBeenCalled()
  })

  it('shows a name another person has under the Name field', async () => {
    savePerson.mockRejectedValue(new NameTakenError('Another person already has this name.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')
    await user.type(within(pane()).getByLabelText('Name'), 's{Enter}')

    expect(await screen.findByText('Another person already has this name.')).toBeTruthy()
  })

  it('shows another refusal as an alert', async () => {
    savePerson.mockRejectedValue(new IntegrityError('The person no longer exists.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')
    await user.click(within(pane()).getByRole('button', { name: 'Save' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('The person no longer exists.')
  })
})

const mergeIntoMother = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
  await pick(user, within(pane()).getByLabelText('Merge into'), 'Mother')
  await user.click(within(pane()).getByRole('button', { name: 'Merge into Mother' }))
}

describe('merging', () => {
  it('merges into the kept person, chooses it and offers Undo that puts everything back', async () => {
    const removed = { id: 'mom', name: 'Mom', created_at: 'a', updated_at: 'b' }
    const move = { transactions: { ids: ['l1'], deletedLinks: [] } }
    mergePerson.mockResolvedValue({ row: removed, move })
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await mergeIntoMother(user)

    expect(mergePerson).toHaveBeenCalledWith('mom', 'mother')
    await waitFor(() => expect(useChosenEntry.getState().chosen).toBe('mother'))
    expect(message()?.text).toBe('“Mom” merged into “Mother”.')
    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
    await message()?.action?.()
    expect(restorePerson).toHaveBeenCalledWith(removed, move)
  })

  it('offers every other person to merge into, sorted', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
    const options = await offered(user, within(pane()).getByLabelText('Merge into'))
    expect(options).toEqual(['Mother', 'My son', 'Wife'])
  })

  it('says why a merge is refused and keeps the person chosen', async () => {
    mergePerson.mockRejectedValue(new IntegrityError('The person no longer exists.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await mergeIntoMother(user)

    await waitFor(() => expect(message()?.text).toBe('The person no longer exists.'))
    expect(useChosenEntry.getState().chosen).toBe('mom')
  })

  it('has "Merge into" closed after the tab is left and the person is chosen again', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<PeoplePage />)
    await choose(user, '@Wife')
    await user.click(within(pane()).getByRole('button', { name: 'Merge' }))
    unmount()
    render(<PeoplePage />)
    await choose(user, '@Wife')

    expect(within(pane()).queryByLabelText('Merge into')).toBeNull()
  })

  it('says why the undo is refused', async () => {
    mergePerson.mockResolvedValue({
      row: { id: 'mom', name: 'Mom', created_at: 'a', updated_at: 'b' },
      move: {},
    })
    restorePerson.mockRejectedValue(new NameTakenError('Another person already has this name.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await mergeIntoMother(user)
    await waitFor(() => expect(message()?.action).toBeDefined())
    await message()?.action?.()

    expect(message()).toEqual({
      text: 'Not undone. Another person already has this name.',
      action: undefined,
    })
  })
})

const pressDelete = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(within(pane()).getByRole('button', { name: 'Delete' }))

describe('deleting', () => {
  it('deletes at once, no longer shows the person and offers Undo that puts the row back', async () => {
    const row = { id: 'mom', name: 'Mom', created_at: 'a', updated_at: 'b' }
    deletePerson.mockResolvedValue(row)
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await pressDelete(user)

    expect(deletePerson).toHaveBeenCalledWith('mom')
    await waitFor(() => expect(message()?.text).toBe('Person deleted.'))
    expect(useChosenEntry.getState().chosen).toBeUndefined()
    await message()?.action?.()
    expect(restorePerson).toHaveBeenCalledWith(row)
  })

  it('says why a delete is refused and keeps the person chosen', async () => {
    deletePerson.mockRejectedValue(new IntegrityError('The person no longer exists.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await pressDelete(user)

    await waitFor(() => expect(message()?.text).toBe('The person no longer exists.'))
    expect(useChosenEntry.getState().chosen).toBe('mom')
  })

  it('is dimmed for a person with transactions, and the pane says why', async () => {
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Wife')

    expectKept('Cannot be deleted while it has transactions.')
    expect(within(pane()).getByRole('button', { name: 'Merge' })).toBeTruthy()
  })

  it('is dimmed for a person that only a receipt header uses, and the pane says why', async () => {
    stored.people = [person('mom', 'Mom', 0, 1), person('wife', 'Wife')]
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')

    expectKept('Cannot be deleted while it is in the header of a receipt.')
    expect(within(pane()).queryByText('None, so it can be deleted')).toBeNull()
    expect(within(pane()).getByText('None')).toBeTruthy()
  })

  it('says why the undo is refused', async () => {
    deletePerson.mockResolvedValue({ id: 'mom', name: 'Mom', created_at: 'a', updated_at: 'b' })
    restorePerson.mockRejectedValue(new NameTakenError('Another person already has this name.'))
    const user = userEvent.setup()
    render(<PeoplePage />)
    await choose(user, '@Mom')
    await pressDelete(user)
    await waitFor(() => expect(message()?.action).toBeDefined())
    await message()?.action?.()

    expect(message()?.text).toBe('Not undone. Another person already has this name.')
  })
})

function WithPaneKeys() {
  usePaneCommands()
  useShortcutListener('/lists/people')
  return <PeoplePage />
}

const prefix = (user: ReturnType<typeof userEvent.setup>, key: string) =>
  user.keyboard(`{Control>}b{/Control}${key}`)
const hasFocus = (element: HTMLElement) => element.matches(':focus')
const nameField = () => within(pane()).getByLabelText('Name')
const badge = (number: string) => screen.getByText(number, { selector: '[data-pane] > span' })

describe('panes', () => {
  it('opens in the list on the first person, and moves into the form with Enter', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    expect(hasFocus(entry('@Mom'))).toBe(true)

    await user.keyboard('{ArrowDown}{Enter}')
    expect(useChosenEntry.getState().chosen).toBe('mother')
    expect(hasFocus(nameField())).toBe(true)
  })

  it('makes the list one Tab stop and the tab row another, and the arrows move through the list', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    const openTab = screen.getByRole('link', { name: 'People' })

    await user.tab()
    expect(hasFocus(openTab)).toBe(true)
    await user.tab()
    expect(hasFocus(entry('@Mom'))).toBe(true)
    await user.keyboard('{ArrowDown}')
    await user.tab()
    expect(hasFocus(openTab)).toBe(true)
    await user.tab({ shift: true })
    expect(hasFocus(entry('@Mother'))).toBe(true)
  })

  it('moves between the list and the form with prefix 1 and prefix 2', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    await user.keyboard('{Enter}')
    await user.tab()

    await prefix(user, '1')
    expect(hasFocus(entry('@Mom'))).toBe(true)
    await prefix(user, '2')
    const save = within(pane()).getByRole('button', { name: 'Save' })
    expect(hasFocus(save)).toBe(true)
  })

  it('shows pane 2 dimmed with no person chosen, where prefix 2 does nothing', async () => {
    const user = userEvent.setup()
    render(<WithPaneKeys />)

    await user.keyboard('{Control>}b{/Control}')
    expect(badge('2').className).toContain('border-dashed')
    await user.keyboard('2')
    expect(hasFocus(entry('@Mom'))).toBe(true)
  })

  it('shows the key of the debts of the chosen person in the list and in the form', async () => {
    stored.debts = new Map([['wife', [{ id: 't1' }]]])
    useChosenEntry.setState({ chosen: 'wife' })
    const user = userEvent.setup()
    render(<WithPaneKeys />)

    for (const number of ['1', '2']) {
      await prefix(user, number)
      await user.keyboard('{Control>}b{/Control}')
      expect(debtLink()?.textContent.at(-1)).toBe('J')
      await user.keyboard('{Escape}')
    }
  })

  it('puts the keyboard in the list when the person in the form is deleted', async () => {
    stored.people = [person('son', 'My son'), person('wife', 'Wife', 3)]
    deletePerson.mockResolvedValue({ id: 'son', name: 'My son' })
    const user = userEvent.setup()
    render(<WithPaneKeys />)
    await choose(user, '@My_son')
    await user.keyboard('{Enter}')

    await user.click(within(pane()).getByRole('button', { name: /Delete/ }))
    await waitFor(() => expect(useChosenEntry.getState().chosen).toBeUndefined())
    // The mocked database still has the person, so its row is still there to go back to.
    expect(hasFocus(entry('@My_son'))).toBe(true)
  })
})

describeMergeInto({
  Page: PeoplePage,
  region: 'Person',
  placeholder: 'Choose a person',
  row: '@Wife',
  above: '@My_son',
  name: 'Wife',
})

function WithListKeys() {
  useListsCommands()
  useShortcutListener('/lists/people')
  return <PeoplePage />
}

describe('a person that cannot be deleted', () => {
  it('keeps the key on the dimmed Delete, and prefix x does nothing', async () => {
    const user = userEvent.setup()
    render(<WithListKeys />)
    await choose(user, '@Wife')

    await user.keyboard('{Control>}b{/Control}')
    const button = within(pane()).getByRole('button', { name: 'Delete' })
    expect(button.textContent.trim()).toBe('Delete X')
    await user.keyboard('x')
    expect(deletePerson).not.toHaveBeenCalled()
  })
})
