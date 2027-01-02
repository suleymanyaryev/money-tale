import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  allCommands,
  useCommandStore,
  usableCommands,
  prefixCommands,
} from '@/shared/commands/commands'
import { shortcutLabel } from '@/shared/commands/shortcut'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useGrid } from './stores/grid'
import { useList } from './stores/list'
import { useSearchLine } from './stores/search-line'
import { useSelection } from './stores/selection'
import { useTransactionsCommands } from './commands'

const remembered = vi.hoisted(() => ({
  value: undefined as { date: string | undefined; walletId?: string } | undefined,
}))
const stepDate = vi.hoisted(() => vi.fn())
const stepReceiptDate = vi.hoisted(() => vi.fn())
const deleteCurrent = vi.hoisted(() => vi.fn())
const deleteSelectedRow = vi.hoisted(() => vi.fn())
const enterDetails = vi.hoisted(() => vi.fn())
vi.mock('./hooks/use-add-pane-settings', () => ({ useAddPaneSettings: () => remembered.value }))
vi.mock('./utils/add-pane-settings', () => ({ stepDate }))
vi.mock('./utils/edit-slip', () => ({ stepReceiptDate }))
vi.mock('./utils/edit-proposal-header', () => ({ stepProposalDate: vi.fn() }))
vi.mock('./utils/delete-transaction', () => ({ deleteCurrent, deleteSelectedRow }))
vi.mock('./utils/details-selection', () => ({ enterDetails }))
const open = vi.hoisted(() => ({
  rows: [] as { date: string; personIds: string; tagIds: string }[],
}))
const startReceipt = vi.hoisted(() => vi.fn())
const closeReceipt = vi.hoisted(() => vi.fn())
const continueReceipt = vi.hoisted(() => vi.fn())
const wallets = vi.hoisted(() => ({
  query: {},
  rows: [] as { id: string; archived: number }[],
}))
const rows = vi.hoisted(() => ({
  query: {},
  stored: [] as {
    id: string
    receiptId: string | null
    transferId?: string
    itemId?: string | null
    productId?: string | null
    shopId?: string
  }[],
}))
vi.mock('@/db/transaction-queries', () => ({ transactionsByIdsQuery: () => rows.query }))
vi.mock('@/db/find', () => ({}))
vi.mock('@/db/many-transactions', () => ({}))
vi.mock('@/db/proposals', () => ({}))
vi.mock('@/db/receipts', () => ({ openReceiptQuery: {} }))
vi.mock('@/db/wallets', () => ({ walletsQuery: wallets.query }))
vi.mock('@/db/use-live-query', () => ({
  useLiveQuery: (query: object) => {
    if (query === rows.query) {
      return rows.stored
    }
    return query === wallets.query ? wallets.rows : open.rows
  },
}))
vi.mock('./utils/receipt-actions', () => ({ startReceipt, closeReceipt, continueReceipt }))
vi.mock('./utils/move-line', () => ({ addIn: vi.fn(), takeOut: vi.fn() }))
const repeatRow = vi.hoisted(() => vi.fn())
const clearEntered = vi.hoisted(() => vi.fn())
vi.mock('./utils/entered-actions', () => ({ addEmptyRow: vi.fn(), clearEntered }))
vi.mock('./utils/repeat-row', () => ({ repeatRow }))
vi.mock('./utils/run-scan', () => ({}))
vi.mock('@/db/scanning-endpoint', () => ({ scanningEndpointQuery: {}, readEndpoint: () => ({}) }))
const last = vi.hoisted(() => ({ row: undefined as { id: string } | undefined }))
vi.mock('./hooks/use-last-row', () => ({ useLastRow: () => last.row }))
const page = vi.hoisted(() => ({ pathname: '/' }))
const navigate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: page.pathname, search: {} } }),
}))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

beforeEach(() => {
  page.pathname = '/'
  navigate.mockReset()
  clearEntered.mockReset()
  remembered.value = { date: '2026-12-31' }
  stepDate.mockReset()
  stepReceiptDate.mockReset()
  deleteCurrent.mockReset()
  deleteSelectedRow.mockReset()
  enterDetails.mockReset()
  startReceipt.mockReset()
  closeReceipt.mockReset()
  continueReceipt.mockReset()
  rows.stored = []
  repeatRow.mockReset()
  last.row = undefined
  open.rows = []
  wallets.rows = [
    { id: 'old', archived: 1 },
    { id: 'cash', archived: 0 },
    { id: 'card', archived: 0 },
  ]
  useList.setState({
    month: undefined,
    chosen: undefined,
    chosenHasLeft: false,
    focusedRow: undefined,
    receiptRow: undefined,
    searchFormOpen: false,
  })
  useGrid.setState({ selected: undefined })
  useSelection.setState({ ids: [] })
  useSearchLine.setState({ applied: [] })
  usePaneStore.setState({ activeNumber: 1 })
})
afterEach(cleanup)

function command(title: string) {
  renderHook(() => useTransactionsCommands())
  return usableCommands(useCommandStore.getState().groups).find((found) => found.title === title)!
}

const titles = () => usableCommands(useCommandStore.getState().groups).map(({ title }) => title)

describe('transactions commands', () => {
  it('steps the date a day back and forward from the stored one', () => {
    command('Add pane: date a day back').run()
    expect(stepDate).toHaveBeenLastCalledWith(-1, '2026-12-18')
    command('Add pane: date a day forward').run()
    expect(stepDate).toHaveBeenLastCalledWith(1, '2026-12-18')
  })

  it('steps the date of the open receipt instead', () => {
    open.rows = [{ date: '2026-03-04', personIds: '[]', tagIds: '[]' }]
    command('Add pane: date a day back').run()
    expect(stepReceiptDate).toHaveBeenLastCalledWith(-1)
    command('Add pane: date a day forward').run()
    expect(stepReceiptDate).toHaveBeenLastCalledWith(1)
    expect(stepDate).not.toHaveBeenCalled()
  })

  it('works on the Transactions page, also in the quick line, with Alt+[ and Alt+]', () => {
    const back = command('Add pane: date a day back')
    expect(back).toMatchObject({ shortcut: 'alt+[', shortcutPage: '/', worksWhileTyping: true })
    expect(shortcutLabel('alt+]')).toContain(']')
  })
})

describe('the commands of just entered', () => {
  it('has Alt+C to clear just entered and Alt+R for an empty row, working in the quick line', () => {
    expect(command('Add pane: clear just entered')).toMatchObject({
      shortcut: 'alt+c',
      shortcutPage: '/',
      worksWhileTyping: true,
    })
    expect(command('Add pane: empty row')).toMatchObject({
      shortcut: 'alt+r',
      shortcutPage: '/',
      worksWhileTyping: true,
    })
  })
})

describe('the add pane’s commands that the palette runs from another page', () => {
  it.each([
    ['Add pane: clear just entered', clearEntered, []],
    ['Add pane: date a day back', stepDate, [-1, '2026-12-18']],
    ['Add pane: date a day forward', stepDate, [1, '2026-12-18']],
  ])('%s goes to Transactions first, and then acts', (title, act, args) => {
    page.pathname = '/wallets'
    command(title).run()
    expect(navigate).toHaveBeenCalledWith({ to: '/' })
    expect(act).toHaveBeenCalledWith(...args)
    expect(navigate.mock.invocationCallOrder[0]).toBeLessThan(act.mock.invocationCallOrder[0]!)
  })

  it.each([
    'Add pane: clear just entered',
    'Add pane: date a day back',
    'Add pane: date a day forward',
  ])('%s does not navigate on Transactions, which would drop the filters', (title) => {
    command(title).run()
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('opening the details', () => {
  it('is not offered with no current transaction, or while some are selected', () => {
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Transaction: open the details')
    cleanup()

    useList.setState({ chosen: 'a' })
    useSelection.setState({ ids: ['a', 'b'] })
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Transaction: open the details')
  })
})

describe('Alt+A', () => {
  it('repeats the last row, working in the quick line', () => {
    last.row = { id: 't1' }
    const repeat = command('Add pane: repeat the last row')
    expect(repeat).toMatchObject({ shortcut: 'alt+a', shortcutPage: '/', worksWhileTyping: true })
    repeat.run()
    expect(repeatRow).toHaveBeenCalledWith({ id: 't1' }, false)
  })

  it('is offered only when there is a row to repeat', () => {
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Add pane: repeat the last row')
  })
})

describe('the list commands', () => {
  it('step the month of the list from the add pane’s month, or from the month it browsed to', () => {
    command('List: previous month').run()
    expect(useList.getState().month).toBe('2026-11')
    useList.setState({ month: '2026-05' })
    command('List: next month').run()
    expect(useList.getState().month).toBe('2026-06')
  })

  it('are offered for the chosen transaction only, which they delete or open', () => {
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Transaction: delete')
    cleanup()

    useList.setState({ chosen: 'a' })
    command('Transaction: delete').run()
    expect(deleteCurrent).toHaveBeenCalledWith('a')
    command('Transaction: open the details').run()
    expect(enterDetails).toHaveBeenCalledWith('a')
  })
})

const deleting = () =>
  usableCommands(useCommandStore.getState().groups).filter(
    ({ shortcut }) => shortcut === 'prefix x',
  )

describe('prefix x', () => {
  it('deletes the chosen transaction while the list or the details is active', () => {
    useList.setState({ chosen: 'a' })
    for (const pane of [1, 2]) {
      usePaneStore.setState({ activeNumber: pane, activeName: ['list', 'details'][pane - 1] })
      renderHook(() => useTransactionsCommands())
      expect(deleting().map(({ title }) => title)).toEqual(['Transaction: delete'])
      cleanup()
    }
  })

  it.each([
    [1, 'b', 'the row with the keyboard in the list'],
    [2, 'a', 'the open transaction in its details'],
  ])('in pane %s deletes %s, %s', (pane, id) => {
    useList.setState({ chosen: 'a', chosenHasLeft: true, focusedRow: 'b' })
    usePaneStore.setState({ activeNumber: pane, activeName: ['list', 'details'][pane - 1] })
    command('Transaction: delete').run()
    expect(deleteCurrent).toHaveBeenCalledExactlyOnceWith(id)
    command('Transaction: open the details').run()
    expect(enterDetails).toHaveBeenCalledExactlyOnceWith(id)
  })

  it('is not there in the list for a chosen transaction that has left it, with no row having the keyboard', () => {
    useList.setState({ chosen: 'a', chosenHasLeft: true })
    usePaneStore.setState({ activeNumber: 1, activeName: 'list' })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
  })

  it('leaves prefix d to the Debts page', () => {
    useList.setState({ chosen: 'a' })
    renderHook(() => useTransactionsCommands())
    const shortcuts = allCommands(useCommandStore.getState().groups).map(({ shortcut }) => shortcut)
    expect(shortcuts).not.toContain('prefix d')
  })

  it('deletes the selected row while the grid is active', () => {
    useGrid.setState({ selected: { rowId: 't1', col: 0 } })
    usePaneStore.setState({ activeNumber: 2 })
    renderHook(() => useTransactionsCommands())
    const [found] = deleting()
    expect(found?.title).toBe('Just entered: delete the row')
    found!.run()
    expect(deleteSelectedRow).toHaveBeenCalled()
  })

  it('is not there in the quick line, or with nothing to delete', () => {
    usePaneStore.setState({ activeNumber: 3 })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
    cleanup()

    usePaneStore.setState({ activeNumber: 2 })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
  })

  it('is not offered on another page, whose palette would delete what does not show', () => {
    page.pathname = '/wallets'
    usePaneStore.setState({ activeNumber: 2 })
    useGrid.setState({ selected: { rowId: 't1', col: 0 } })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
    cleanup()

    useList.setState({ chosen: 'a' })
    renderHook(() => useTransactionsCommands())
    expect(deleting()).toEqual([])
  })

  it('is always listed for Settings, for all that it deletes', () => {
    usePaneStore.setState({ activeNumber: 3 })
    renderHook(() => useTransactionsCommands())
    const listed = allCommands(useCommandStore.getState().groups)
      .filter(({ shortcut }) => shortcut === 'prefix x')
      .map(({ title }) => title)
    expect(listed).toEqual([
      'Transaction: delete',
      'Selected transactions: delete',
      'Just entered: delete the row',
    ])
  })
})

const inPane = (activeNumber: number, activeName: string) =>
  usePaneStore.setState({ activeNumber, activeName })
/** The commands that `prefix h` runs in the active pane. */
const onPrefixH = () => {
  const { groups } = useCommandStore.getState()
  return prefixCommands(groups, '/', usePaneStore.getState().activeName)
    .filter(({ shortcut }) => shortcut === 'prefix h')
    .map(({ title }) => title)
}

describe('Price history', () => {
  beforeEach(() => {
    rows.stored = [
      { id: 'a', receiptId: null, itemId: 'cola', productId: null, shopId: 'ak-gaya' },
      { id: 'b', receiptId: null, itemId: 'cola', productId: 'pepsi' },
      { id: 'none', receiptId: null, itemId: null, productId: null },
      { id: 'out', receiptId: null, itemId: null, productId: null, transferId: 't1' },
    ]
    useList.setState({ chosen: 'a' })
    inPane(1, 'list')
  })

  it.each([
    [1, 'list'],
    [2, 'details'],
  ])('opens the prices of the item in pane %s, the %s, without its shop', (number, name) => {
    inPane(number, name)
    command('Price history').run()
    expect(onPrefixH()).toEqual(['Price history'])
    expect(navigate.mock.calls).toStrictEqual([
      [{ to: '/prices', search: { item: 'cola', product: undefined } }],
    ])
  })

  it('narrows them to the product of the row', () => {
    useList.setState({ chosen: 'b' })
    command('Price history').run()
    expect(navigate).toHaveBeenCalledExactlyOnceWith({
      to: '/prices',
      search: { item: 'cola', product: 'pepsi' },
    })
  })

  it('takes the row with the keyboard, and chooses it for Back', () => {
    useList.setState({ chosen: undefined, focusedRow: 'b' })
    command('Price history').run()
    expect(navigate.mock.calls[0]![0]).toMatchObject({ search: { product: 'pepsi' } })
    expect(useList.getState().chosen).toBe('b')
  })

  it.each([
    ['a transaction with no item', 'none'],
    ['a transfer', 'out'],
    ['no current transaction', undefined],
  ])('is not there for %s', (_, chosen) => {
    useList.setState({ chosen })
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Price history')
    expect(onPrefixH()).toEqual([])
    expect(
      allCommands(useCommandStore.getState().groups).filter(
        ({ title }) => title === 'Price history',
      ),
    ).toHaveLength(1)
  })

  it('is not there for a row that is only in the grid of the add pane', () => {
    useList.setState({ chosen: undefined })
    useGrid.setState({ selected: { rowId: 'a', col: 0 } })
    inPane(2, 'add')
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Price history')
  })

  it('is not offered on another page, where nothing shows which one is chosen', () => {
    page.pathname = '/items'
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Price history')
  })
})

describe('prefix r', () => {
  it('starts a receipt on the date of the add pane and the first active wallet', () => {
    const start = command('Receipt: start')
    expect(start).toMatchObject({ shortcut: 'prefix r', shortcutPage: '/' })
    start.run()
    expect(startReceipt).toHaveBeenLastCalledWith({ date: '2026-12-31', walletId: 'cash' })
  })

  it('starts it in the remembered wallet', () => {
    remembered.value = { date: '2026-12-31', walletId: 'card' }
    command('Receipt: start').run()
    expect(startReceipt).toHaveBeenLastCalledWith({ date: '2026-12-31', walletId: 'card' })
  })

  it('closes the open one, whose date the list’s month follows', () => {
    open.rows = [{ date: '2026-03-04', personIds: '[]', tagIds: '[]' }]
    command('Receipt: close').run()
    expect(closeReceipt).toHaveBeenCalled()
    command('List: previous month').run()
    expect(useList.getState().month).toBe('2026-02')
  })

  it('is not offered without a wallet', () => {
    wallets.rows = []
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain('Receipt: start')
  })
})

const offered = () => {
  cleanup()
  renderHook(() => useTransactionsCommands())
  return titles().includes('Receipt: continue')
}

describe('continuing a receipt', () => {
  it('is offered from any pane for the row of a receipt that is current in the list', () => {
    useList.setState({ receiptRow: 'r1' })
    command('Receipt: continue').run()
    expect(continueReceipt).toHaveBeenCalledWith('r1')
    for (const activeNumber of [2, 3]) {
      usePaneStore.setState({ activeNumber })
      expect(offered()).toBe(true)
    }
  })

  it('is offered for a receipt line chosen in the list or the grid, and no other', () => {
    rows.stored = [
      { id: 'milk', receiptId: 'r1' },
      { id: 'taxi', receiptId: null },
    ]
    expect(offered()).toBe(false)
    useList.setState({ chosen: 'taxi' })
    expect(offered()).toBe(false)
    useList.setState({ chosen: 'milk' })
    expect(offered()).toBe(true)

    useList.setState({ chosen: undefined })
    usePaneStore.setState({ activeNumber: 2 })
    useGrid.setState({ selected: { rowId: 'milk', col: 0 } })
    expect(offered()).toBe(true)
  })

  it('does not offer to put a transfer on the open receipt', () => {
    const title = 'Transaction: add to the open receipt'
    open.rows = [{ date: '2026-12-18', personIds: '[]', tagIds: '[]' }]
    useList.setState({ chosen: 'a' })
    rows.stored = [{ id: 'a', receiptId: null, transferId: 'transfer-1' }]
    renderHook(() => useTransactionsCommands())
    expect(titles()).not.toContain(title)
    cleanup()

    rows.stored = [{ id: 'a', receiptId: null }]
    renderHook(() => useTransactionsCommands())
    expect(titles()).toContain(title)
  })
})

const withKey = (key: string) => {
  cleanup()
  renderHook(() => useTransactionsCommands())
  return usableCommands(useCommandStore.getState().groups)
    .filter(({ shortcut }) => shortcut === `prefix ${key}`)
    .map(({ title }) => title)
}

describe('the keys of the page', () => {
  it('are listed at all times, each on this page alone', () => {
    page.pathname = '/settings'
    renderHook(() => useTransactionsCommands())
    const keys = allCommands(useCommandStore.getState().groups)
      .filter(
        ({ shortcut, shortcutPage }) => shortcut?.startsWith('prefix') && shortcutPage === '/',
      )
      .map(({ shortcut }) => shortcut!.slice('prefix '.length))
    expect(keys.join(' ')).toBe('y n r m k o p v [ ] a h x e x x z h g z h z g + -')
  })

  it('step the month with [ and ] from any pane', () => {
    for (const activeNumber of [1, 2, 3]) {
      usePaneStore.setState({ activeNumber })
      expect(withKey('[')).toEqual(['List: previous month'])
      expect(withKey(']')).toEqual(['List: next month'])
    }
  })

  it('go to the wallet shown with v from any pane', () => {
    for (const activeNumber of [1, 2, 3]) {
      usePaneStore.setState({ activeNumber })
      expect(withKey('v')).toEqual(['List: choose the wallet'])
    }
  })

  it('have the CSV file only while searching, and the wallet shown then too', () => {
    expect(withKey('y')).toEqual([])
    useSearchLine.setState({ applied: [{ field: 'text', value: 'taxi' }] })
    expect(withKey('v')).toEqual(['List: choose the wallet'])
    expect(withKey('y')).toEqual(['Export the matches as CSV'])
  })

  it('take a line out with o or put it on the open receipt with p, and continue its receipt with k', () => {
    useList.setState({ chosen: 'a' })
    rows.stored = [{ id: 'a', receiptId: 'r1' }]
    expect([withKey('o'), withKey('p'), withKey('k')].flat()).toEqual([
      'Transaction: take out of the receipt',
      'Receipt: continue',
    ])
    rows.stored = [{ id: 'a', receiptId: null }]
    open.rows = [{ date: '2026-12-18', personIds: '[]', tagIds: '[]' }]
    expect([withKey('o'), withKey('p'), withKey('k')].flat()).toEqual([
      'Transaction: add to the open receipt',
    ])
  })

  it('leave a chosen transaction alone while the selection or the search form covers it', () => {
    useList.setState({ chosen: 'a', searchFormOpen: true })
    usePaneStore.setState({ activeNumber: 2 })
    rows.stored = [{ id: 'a', receiptId: 'r1' }]
    expect([withKey('o'), withKey('k')].flat()).toEqual([])
    useList.setState({ searchFormOpen: false })
    useSelection.setState({ ids: ['b'] })
    expect([withKey('o'), withKey('k')].flat()).toEqual([])
  })

  it('clear the selection with z, except under the search form', () => {
    expect(withKey('z')).toEqual([])
    useSelection.setState({ ids: ['a'] })
    expect(withKey('z')).toEqual(['Selected transactions: clear the selection'])
    useList.setState({ searchFormOpen: true })
    expect(withKey('z')).toEqual([])
  })
})

/** The x, k and o keys after the prefix in that pane. */
const lineKeysIn = (pane: string) =>
  prefixCommands(useCommandStore.getState().groups, '/', pane)
    .filter(({ shortcut }) => /^prefix [xko]$/.test(shortcut!))
    .map(({ title }) => title)

describe('the keys of the current transaction', () => {
  it('work from the list, the details and the add grid, and not from the quick line', () => {
    useList.setState({ chosen: 'a' })
    rows.stored = [{ id: 'a', receiptId: 'r1' }]
    renderHook(() => useTransactionsCommands())
    const all = ['Receipt: continue', 'Transaction: take out of the receipt', 'Transaction: delete']

    for (const pane of ['list', 'details', 'add']) {
      expect(lineKeysIn(pane)).toEqual(all)
    }
    expect(lineKeysIn('quick line')).toEqual([])
  })
})
