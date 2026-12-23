import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteTransaction } from '@/db/transactions'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useTransactionsCommands } from '../commands'
import { readSearch } from '../logic/filter-params'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { useSelection } from '../stores/selection'
import { TransactionsPage } from './transactions-page'

interface Row {
  id: string
  date: string
  walletId: string
  categoryId: string | null
  note: string
  tagIds: string
  [column: string]: unknown
}

const stored = vi.hoisted(() => ({
  rows: [] as Row[],
  tags: [] as object[],
  /** The database has not answered the last query yet. */
  late: false,
  /** The search has had no answer at all. */
  unfound: false,
  /** The rows to draw have not been read yet, though it is known which they are. */
  unread: false,
  /** Those read last, which stay until the next are. */
  read: undefined as string[] | undefined,
  changeTransfer: vi.fn(),
  deleteMany: vi.fn(),
  restoreMany: vi.fn(),
  changeMany: vi.fn(),
  undoChangeMany: vi.fn(),
  moreCategories: [] as object[],
}))
const changed = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = { version: 0 }
  return {
    state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    tell: () => {
      state.version++
      for (const listener of listeners) {
        listener()
      }
    },
  }
})

/** A query is a function here, and its answer is what it returns. */
type Query = () => unknown[] | undefined
vi.mock('@/db/use-live-query', async () => {
  const { useSyncExternalStore } = await import('react')
  const useLiveQuery = (query: Query | undefined) => {
    // The compiler would keep the answer of a query after the stored rows change.
    'use no memo'
    useSyncExternalStore(changed.subscribe, () => changed.state.version)
    return query?.()
  }
  return {
    useLiveQuery,
    useLiveAnswer: (query: Query | undefined) => ({
      rows: useLiveQuery(query),
      isCurrent: !stored.late,
    }),
  }
})
const isMatch =
  (row: Row) =>
  ({ field, value }: { field: string; value: string }) => {
    if (field === 'from') {
      return row.date >= value
    }
    if (field === 'finish') {
      return row.toFinish === 1
    }
    return field === 'text'
      ? row.note.toLowerCase().includes(value.toLowerCase())
      : [row.walletId, row.categoryId, ...(JSON.parse(row.tagIds) as string[])].includes(value)
  }
// How the filters find is tested in src/db/find.test.ts. Here it only has to be plausible.
vi.mock('@/db/find', () => ({
  findQuery: (filters: { field: string; value: string }[]) => () => {
    if (stored.unfound) {
      return undefined
    }
    const fields = Object.values(Object.groupBy(filters, ({ field }) => field))
    const found = stored.rows.filter((row) => fields.every((anyOf) => anyOf!.some(isMatch(row))))
    if (found.length === 0) {
      // Nothing is read then, and the rows read last are forgotten.
      stored.read = undefined
    }
    return found
  },
}))
const none = vi.hoisted(() => () => [])
vi.mock('@/db/transactions', () => ({
  transactionsOfMonthQuery: (month: string, walletId?: string) => () =>
    stored.rows.filter(
      (row) => row.date.startsWith(month) && (!walletId || row.walletId === walletId),
    ),
  listedByIdsQuery: (ids: string[]) => () => {
    if (!stored.unread) {
      stored.read = ids
    }
    const { read } = stored
    return read && stored.rows.filter(({ id }) => read.includes(id))
  },
  transactionsByIdsQuery: (ids: string[]) => () => stored.rows.filter(({ id }) => ids.includes(id)),
  lastCategoryOfItemsQuery: none,
  lastCategoryOfProductsQuery: none,
  lastUnitOfItemsQuery: none,
  purchasesQuery: () => none,
  addTransaction: vi.fn(),
  changeTransaction: (id: string, change: Partial<Row>) => {
    stored.rows = stored.rows.map((row) => (row.id === id ? { ...row, ...change } : row))
    changed.tell()
    return Promise.resolve({})
  },
  deleteTransaction: vi.fn(),
  restoreTransaction: vi.fn(),
}))
vi.mock('@/db/transfers', () => ({
  transactionsWithTransferPartsQuery: (ids: string[]) => () =>
    stored.rows.filter(
      ({ id, transferId }) =>
        ids.includes(id) ||
        (transferId &&
          stored.rows.some((part) => part.transferId === transferId && ids.includes(part.id))),
    ),
  transferIdOf: vi.fn(),
  addTransfer: vi.fn(),
  changeTransfer: stored.changeTransfer,
  deleteTransfer: vi.fn(),
  restoreTransfer: vi.fn(),
}))
vi.mock('@/db/many-transactions', () => ({
  deleteMany: stored.deleteMany,
  restoreMany: stored.restoreMany,
  changeMany: stored.changeMany,
  undoChangeMany: stored.undoChangeMany,
}))
vi.mock('@/db/receipts', () => ({
  openReceiptQuery: none,
  receiptLinesQuery: () => none,
  receiptsByIdsQuery: () => none,
  linesOfReceiptsQuery: () => none,
  startReceipt: vi.fn(),
  closeReceipt: vi.fn(),
  continueReceipt: vi.fn(),
  changeReceiptHeader: vi.fn(),
  stepReceiptDate: vi.fn(),
  addReceiptLine: vi.fn(),
  discountReceipt: vi.fn(),
  undoDiscount: vi.fn(),
  takeOutOfReceipt: vi.fn(),
  undoTakeOut: vi.fn(),
  addToReceipt: vi.fn(),
  undoAddToReceipt: vi.fn(),
}))
vi.mock('@/db/settings', () => ({
  settingQuery: () => none,
  saveSetting: () => Promise.resolve(),
  changeSetting: () => Promise.resolve(),
}))
vi.mock('@/db/categories', () => ({
  categoriesQuery: () => [
    ...[
      ['taxi', 'Taxi', 0],
      ['old-gym', 'Gym', 1],
      ['correction', 'Correction', 0],
      ['transfer', 'Transfer', 0],
      ['commission', 'Commission', 0],
      ['food', 'Food', 0],
    ].map(([id, name, archived]) => ({
      id,
      name,
      kind: 'expense',
      parent_id: null,
      icon: 'car',
      color: 'blue',
      archived,
    })),
    ...stored.moreCategories,
  ],
}))
vi.mock('@/db/wallets', () => ({
  walletsQuery: () => [
    { id: 'cash', name: 'Cash', currency: 'TMT', balance: 100_000, archived: 0 },
    { id: 'usd', name: 'Dollars', currency: 'USD', balance: 0, archived: 0 },
    { id: 'old-card', name: 'Old card', currency: 'TMT', balance: 0, archived: 1 },
  ],
}))
vi.mock('@/db/tags', () => ({ tagsQuery: () => stored.tags, addTag: vi.fn() }))
vi.mock('@/db/items', () => ({ itemsQuery: none, addItem: vi.fn() }))
vi.mock('@/db/products', () => ({ productsQuery: none, addProduct: vi.fn() }))
vi.mock('@/db/people', () => ({ peopleQuery: none, addPerson: vi.fn() }))
vi.mock('@/db/events', () => ({ eventsQuery: none, addEvent: vi.fn() }))
vi.mock('@/db/shops', () => ({ shopsQuery: none, addShop: vi.fn() }))
vi.mock('@/db/units', () => ({ unitsQuery: none, addUnit: vi.fn() }))
vi.mock('@/db/rates', () => ({
  ratesValidOnQuery: () => none,
  ratesQuery: none,
  saveRate: vi.fn(),
}))
vi.mock('@/db/debts', () => ({}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

const row = (id: string, date: string, note: string, extra: Partial<Row> = {}): Row => ({
  id,
  date,
  note,
  walletId: 'cash',
  amount: -1000,
  rate: 1,
  categoryId: 'taxi',
  itemId: null,
  productId: null,
  personIds: '[]',
  tagIds: '[]',
  eventId: null,
  shopId: null,
  toFinish: 0,
  priceBeforeDiscount: null,
  refund: 0,
  quantity: null,
  unitId: null,
  sizeQuantity: null,
  sizeUnitId: null,
  periodStart: null,
  periodEnd: null,
  originalAmount: null,
  originalCurrency: null,
  createdAt: id,
  receiptId: null,
  position: null,
  transferId: null,
  otherId: null,
  otherWalletId: null,
  otherAmount: null,
  ...extra,
})

class NoObserver {
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', NoObserver)
  Element.prototype.scrollIntoView = vi.fn()
  stored.late = false
  stored.unfound = false
  stored.unread = false
  stored.read = undefined
  stored.changeTransfer.mockReset()
  stored.changeTransfer.mockResolvedValue({ out: {}, into: {} })
  stored.deleteMany.mockReset()
  stored.moreCategories = []
  stored.tags = [{ id: 'home-ag', name: 'home-ag' }]
  stored.rows = [
    row('now', '2026-12-17', 'this month'),
    row('airport', '2026-10-05', 'Airport', { tagIds: '["home-ag"]' }),
    row('station', '2026-03-04', 'Station'),
    row('gym', '2025-01-02', 'Airport gym', { categoryId: 'old-gym', walletId: 'old-card' }),
  ]
  useList.setState({
    walletId: undefined,
    month: undefined,
    chosen: undefined,
    receiptRow: undefined,
    unfolded: {},
    paneOpen: false,
    searchFormOpen: false,
  })
  useDetails.setState({ field: 'item', editing: undefined, focus: false })
  useSearchLine.setState({ draft: '', pending: undefined, focus: false, toList: false })
  useSelection.setState({ ids: [], allAsked: false })
  useUndoStore.setState({ message: undefined })
  usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
})
afterEach(cleanup)
afterEach(() => vi.unstubAllGlobals())

async function open(path = '/') {
  const Root = () => {
    useTransactionsCommands()
    usePaneCommands()
    useShortcutListener(router.state.location.pathname)
    return (
      <>
        <Outlet />
        <CommandPalette />
      </>
    )
  }
  const root = createRootRoute({ component: Root })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        validateSearch: readSearch,
        component: TransactionsPage,
      }),
      createRoute({ getParentRoute: () => root, path: '/wallets', component: () => 'Wallets' }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())
  return { user: userEvent.setup(), router }
}

const prefix = '{Control>}b{/Control}'
const line = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Search' })
const hasFocus = (element: Element) => element.matches(':focus')
const chips = () => screen.queryAllByRole('button', { name: /^Remove / })
const chipTexts = () => chips().map(({ textContent }) => textContent)
const list = () => screen.getByRole('region', { name: 'Transactions' })
const transactionId = /^transaction-(.+)$/
const listed = () =>
  within(list())
    .queryAllByRole('button')
    .flatMap(({ id }) => transactionId.exec(id)?.[1] ?? [])
/** The transaction whose row has the keyboard. */
const focused = () =>
  within(list())
    .getAllByRole('button')
    .find((button) => hasFocus(button))?.id

/** With the filters that are there already, after the prefix. */
const comeBack = (user: ReturnType<typeof userEvent.setup>, typed: string) =>
  user.keyboard(`${prefix}/${typed}`)

/** Puts the keyboard in the line and types. */
async function search(typed: string, path?: string) {
  const { user, router } = await open(path)
  await user.keyboard(`${prefix}/${typed}`)
  return { user, router }
}

describe('coming to the line', () => {
  it('has prefix / on the page', async () => {
    await search('')
    expect(hasFocus(line())).toBe(true)
  })

  it('has it on any other page, and opens the line', async () => {
    const { router } = await search('', '/wallets')
    await waitFor(() => expect(hasFocus(line())).toBe(true))
    expect(router.state.location.pathname).toBe('/')
  })

  it('brings the list back over the details on a phone', async () => {
    const { user } = await open()
    await user.click(screen.getByRole('button', { name: /Taxi/ }))
    expect(useList.getState().paneOpen).toBe(true)
    await user.keyboard(`${prefix}/`)
    expect(useList.getState().paneOpen).toBe(false)
  })
})

describe('text', () => {
  it('finds in all dates while it is typed, in place of the month', async () => {
    await search('airport')
    expect(listed()).toEqual(['airport', 'gym'])
    expect(chips()).toEqual([])
    expect(screen.queryByLabelText('Wallet shown')).toBeNull()
    expect(screen.queryByLabelText('Balance shown')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Month' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Month flows' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
  })

  it('becomes a chip on Enter, which goes to the list', async () => {
    await search('airport{Enter}')
    expect(chipTexts()).toEqual(['“airport”'])
    expect(line().value).toBe('')
    expect(focused()).toBe('transaction-airport')
  })

  it('says when nothing matches', async () => {
    await search('zebra')
    expect(screen.getByText('Nothing matches.')).toBeTruthy()
  })
})

describe('a name', () => {
  it('becomes a chip at the space after it, and the text around it stays', async () => {
    await search('airport #home-ag gate')
    expect(chipTexts()).toEqual(['#home-ag'])
    expect(line().value).toBe('airport gate')
  })

  it('adds one filter after another, however quickly they are typed', async () => {
    await search('/taxi #home-ag $cash ')
    expect(chipTexts()).toEqual(['/Taxi', '#home-ag', '$Cash'])
    expect(listed()).toEqual(['airport'])
  })

  it.each(['Enter', 'Tab'])(
    'is taken from the suggestions with %s, staying in the line',
    async (key) => {
      const { user } = await search('/ta')
      expect(screen.getByRole('option', { name: 'Taxi' })).toBeTruthy()
      await user.keyboard(`{${key}}`)
      expect(chipTexts()).toEqual(['/Taxi'])
      expect(line().value).toBe('')
      expect(hasFocus(line())).toBe(true)
    },
  )

  it('is taken with the mouse', async () => {
    const { user } = await search('/ta')
    await user.click(screen.getByRole('option', { name: 'Taxi' }))
    expect(chipTexts()).toEqual(['/Taxi'])
    expect(hasFocus(line())).toBe(true)
  })

  it('has the arrows move in its suggestions, which offer archived and built-in names', async () => {
    const { user } = await search('/')
    const offered = within(screen.getByRole('listbox', { name: 'Suggestions' }))
    const names = offered.getAllByRole('option').map(({ textContent }) => textContent)
    expect(names).toEqual(['Taxi', 'Gym', 'Correction', 'Transfer', 'Commission', 'Food'])
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{Enter}')
    expect(chipTexts()).toEqual(['/Gym'])
    await user.keyboard('$old{Enter}')
    expect(chipTexts()).toEqual(['/Gym', '$Old card'])
    expect(listed()).toEqual(['gym'])
  })
})

describe('a date limit', () => {
  it('becomes a chip, and a new one takes its place in the URL too', async () => {
    const { user, router } = await search('from:2026-03 ')
    expect(chipTexts()).toEqual(['from:2026-03'])
    expect(listed()).toEqual(['now', 'airport', 'station'])
    await user.keyboard('/taxi from:2026-10-05{Enter}')
    expect(chipTexts()).toEqual(['from:2026-10-05', '/Taxi'])
    expect(listed()).toEqual(['now', 'airport'])
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ from: ['2026-10-05'], category: ['taxi'] }),
    )
  })

  it('that is impossible stays with its reason', async () => {
    await search('from:2026-02-30{Enter}')
    expect(screen.getByText(/^Type a real day or month/)).toBeTruthy()
    expect(line().value).toBe('from:2026-02-30')
    expect(hasFocus(line())).toBe(true)
  })
})

describe('Shift+Enter', () => {
  it('keeps only what was typed since the keyboard came to the line', async () => {
    const { user } = await search('airport{Enter}')
    await comeBack(user, '#home-ag this{Shift>}{Enter}{/Shift}')
    expect(chipTexts()).toEqual(['#home-ag', '“this”'])
    expect(hasFocus(line())).toBe(false)
  })

  it('takes the open suggestion', async () => {
    const { user } = await search('station{Enter}')
    await comeBack(user, '#ho{Shift>}{Enter}{/Shift}')
    expect(chipTexts()).toEqual(['#home-ag'])
    expect(focused()).toBe('transaction-airport')
  })

  it('puts the keyboard on a match when nothing matched before', async () => {
    const { user } = await search('zebra{Enter}')
    await comeBack(user, 'station{Shift>}{Enter}{/Shift}')
    expect(focused()).toBe('transaction-station')
  })

  it('leaves out a filter that was typed and removed again', async () => {
    const { user } = await search('/taxi {Backspace}{Backspace}gym{Shift>}{Enter}{/Shift}')
    expect(chipTexts()).toEqual(['“gym”'])
    await user.keyboard('{Enter}')
  })
})

describe('a word that cannot be read', () => {
  it('stays with its reason, and Enter does not leave the line', async () => {
    const { user } = await search('airport /zebra{Enter}')
    expect(screen.getByText('No category “zebra”.')).toBeTruthy()
    expect(line().value).toBe('/zebra')
    expect(chipTexts()).toEqual(['“airport”'])
    expect(hasFocus(line())).toBe(true)

    await user.keyboard('{Shift>}{Enter}{/Shift}')
    expect(line().value).toBe('/zebra')
    expect(hasFocus(line())).toBe(true)

    await user.keyboard('{Backspace}')
    expect(screen.queryByText(/No category/)).toBeNull()
  })

  it('has its reason at the space after it', async () => {
    await search('itme:potato ')
    expect(screen.getByText('“itme:” is not a filter.')).toBeTruthy()
  })
})

describe('leaving the line', () => {
  it('waits for the answer, so a second Enter never opens a row that does not match', async () => {
    const { user } = await open()
    stored.late = true
    await comeBack(user, 'station{Enter}{Enter}')
    expect(hasFocus(list())).toBe(true)
    expect(useList.getState().chosen).toBeUndefined()

    stored.late = false
    act(() => changed.tell())
    expect(focused()).toBe('transaction-station')
  })

  it('goes to the list with Down', async () => {
    await search('airport{ArrowDown}')
    expect(focused()).toBe('transaction-airport')
    expect(line().value).toBe('airport')
  })

  it('clears the text with Esc, then goes to the list with the filters kept', async () => {
    const { user } = await search('#home-ag airport{Escape}')
    expect(line().value).toBe('')
    expect(hasFocus(line())).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-airport')
    expect(chipTexts()).toEqual(['#home-ag'])
  })
})

describe('the keys of a chip', () => {
  const three = '/taxi #home-ag $cash '

  it.each(['Backspace', 'ArrowLeft'])(
    'come with %s in an empty line, which removes nothing',
    async (key) => {
      await search(`${three}{${key}}`)
      expect(chips()).toHaveLength(3)
      expect(hasFocus(chips()[2]!)).toBe(true)
    },
  )

  it('walk with the arrows, and Right on the last one goes to the line', async () => {
    const { user } = await search(three)
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(hasFocus(chips()[1]!)).toBe(true)
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(hasFocus(chips()[0]!)).toBe(true)
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(hasFocus(chips()[2]!)).toBe(true)
    await user.keyboard('{ArrowRight}')
    expect(hasFocus(line())).toBe(true)
  })

  it.each(['Backspace', 'Delete', 'Enter'])(
    'remove with %s and go to the one before, else the next, else the line',
    async (key) => {
      const { user } = await search(three)
      await user.keyboard('{ArrowLeft}{ArrowLeft}')
      await user.keyboard(`{${key}}`)
      expect(chipTexts()).toEqual(['/Taxi', '$Cash'])
      expect(hasFocus(chips()[0]!)).toBe(true)
      await user.keyboard(`{${key}}`)
      expect(chipTexts()).toEqual(['$Cash'])
      expect(hasFocus(chips()[0]!)).toBe(true)
      await user.keyboard(`{${key}}`)
      expect(chips()).toEqual([])
      expect(hasFocus(line())).toBe(true)
    },
  )

  it('go back to the line with Esc', async () => {
    const { user } = await search(three)
    await user.keyboard('{ArrowLeft}{Escape}')
    expect(hasFocus(line())).toBe(true)
    expect(chips()).toHaveLength(3)
  })

  it('remove with the mouse', async () => {
    const { user } = await search(three)
    await user.click(chips()[1]!)
    expect(chipTexts()).toEqual(['/Taxi', '$Cash'])
  })
})

it('puts a character typed on a chip in the line', async () => {
  await search('/taxi {ArrowLeft}[[g')
  expect(hasFocus(line())).toBe(true)
  expect(line().value).toBe('[g')
})

describe('the list of a search', () => {
  it('brings back the month and the wallet with Esc', async () => {
    useList.setState({ month: '2026-10', walletId: 'cash' })
    const { user, router } = await search('#home-ag gate{Enter}')
    await user.keyboard('{ArrowDown}{Escape}')
    expect(chips()).toEqual([])
    expect(screen.getByLabelText('Wallet shown')).toHaveProperty('value', 'cash')
    expect(listed()).toEqual(['airport'])
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  it('keeps the keyboard when Esc clears the search', async () => {
    const { user } = await search('station{Enter}')
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-now')
  })

  it('has no month to step with [ and ]', async () => {
    useList.setState({ month: '2026-10' })
    const { user } = await search('airport{Enter}')
    await user.keyboard('[[]')
    expect(useList.getState().month).toBe('2026-10')
  })

  it('opens the details of a match with Enter', async () => {
    const { user } = await search('station{Enter}')
    await user.keyboard('{Enter}')
    const details = screen.getByRole('region', { name: 'Transaction' })
    expect(within(details).getByText('Station')).toBeTruthy()
    expect(hasFocus(within(details).getByRole('gridcell', { selected: true }))).toBe(true)
  })

  it('never falls back to the month while the first answer is on its way', async () => {
    stored.unfound = true
    await search('air')
    expect(listed()).toEqual([])
    expect(within(list()).queryByRole('region', { name: 'Month flows' })).toBeNull()
    expect(within(list()).queryByText(/match|No transactions/)).toBeNull()

    stored.unfound = false
    act(() => changed.tell())
    expect(listed()).toEqual(['airport', 'gym'])
  })

  it('never falls back to the month when it goes from no match to some', async () => {
    const { user } = await search('airx')
    expect(within(list()).getByText('Nothing matches.')).toBeTruthy()

    stored.unread = true
    await user.keyboard('{Backspace}')
    expect(listed()).toEqual([])
    expect(within(list()).queryByRole('region', { name: 'Month flows' })).toBeNull()
    expect(within(list()).queryByText('Nothing matches.')).toBeNull()

    stored.unread = false
    act(() => changed.tell())
    expect(listed()).toEqual(['airport', 'gym'])
  })

  it('draws one step more while the end is in sight, however late the rows come', async () => {
    let reach: (() => void) | undefined
    class EndInSight extends NoObserver {
      constructor(onChange: (entries: { isIntersecting: boolean }[]) => void) {
        super()
        reach = () => onChange([{ isIntersecting: true }])
      }
    }
    vi.stubGlobal('IntersectionObserver', EndInSight)
    stored.rows = Array.from({ length: 300 }, (_, at) =>
      row(`tea-${at}`, new Date(Date.UTC(2026, 11, 1 - at)).toISOString().slice(0, 10), 'tea'),
    )
    await search('tea')
    expect(listed()).toHaveLength(60)

    stored.unread = true
    for (let frame = 0; frame < 5; frame++) {
      act(() => reach!())
    }
    stored.unread = false
    act(() => changed.tell())
    expect(listed()).toHaveLength(120)
  })

  it('draws the first matches, and more when the keys reach the last one', async () => {
    stored.rows = Array.from({ length: 130 }, (_, at) => {
      const date = new Date(Date.UTC(2026, 11, 18 - at)).toISOString().slice(0, 10)
      return row(`t${at}`, date, 'ride')
    })
    const { user } = await search('ride{Enter}')
    expect(listed()).toHaveLength(60)
    act(() => useList.setState({ chosen: 't58' }))
    await user.keyboard('{ArrowDown}')
    expect(listed()).toHaveLength(120)
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-t60')
  })
})

const total = () => {
  const card = within(screen.getByRole('region', { name: 'Total of the matches' }))
  return {
    count: screen.getByText(/^\d+ match(es)?$/).textContent,
    sums: card.getAllByRole('definition').map(({ textContent }) => textContent),
    net: card.getByText(/^Net/).textContent,
  }
}

const transferPart = (id: string, extra: Partial<Row>) =>
  row(id, '2026-11-02', '', { transferId: 't1', ...extra })

/** 100 dollars exchanged for 1950 manat, with a fee of one dollar. */
const exchange = () => [
  transferPart('out', {
    walletId: 'usd',
    categoryId: 'transfer',
    amount: -10_000,
    rate: 19.5,
    otherId: 'into',
    otherWalletId: 'cash',
    otherAmount: 195_000,
  }),
  transferPart('into', {
    categoryId: 'transfer',
    amount: 195_000,
    otherId: 'out',
    otherWalletId: 'usd',
    otherAmount: -10_000,
  }),
  transferPart('fee', { walletId: 'usd', categoryId: 'commission', amount: -100, rate: 19.5 }),
]

describe('the total', () => {
  it('is of all matches, also those not drawn, and changes with the filters', async () => {
    stored.rows = Array.from({ length: 130 }, (_, at) => {
      const date = new Date(Date.UTC(2026, 11, 18 - at)).toISOString().slice(0, 10)
      return row(`t${at}`, date, at < 2 ? 'ride home' : 'ride')
    })
    const { user } = await search('ride')
    expect(listed()).toHaveLength(60)
    expect(total()).toEqual({
      count: '130 matches',
      sums: ['0.00', '−1,300.00', '−1,300.00'],
      net: 'Net, TMT',
    })
    await user.keyboard(' home')
    expect(total()).toMatchObject({ count: '2 matches', sums: ['0.00', '−20.00', '−20.00'] })
  })

  it('is in the currency of the one wallet, and in the main one for several', async () => {
    stored.rows = exchange()
    const { user } = await search('$dollars ')
    expect(total()).toEqual({
      count: '1 match',
      sums: ['0.00', '−101.00', '−101.00'],
      net: 'Net, USD',
    })
    await user.keyboard('$cash ')
    expect(total()).toEqual({
      count: '1 match',
      sums: ['0.00', '−19.50', '−19.50'],
      net: 'Net, TMT',
    })
  })
})

const details = () => within(screen.getByRole('region', { name: 'Transaction' }))
/** The first row of a transaction. */
const theRow = () =>
  within(list())
    .getAllByRole('button')
    .find(({ id }) => transactionId.test(id))!

describe('a transfer among the matches', () => {
  beforeEach(() => {
    stored.rows = exchange()
  })

  it('is one row, and with one wallet it is the half of that wallet', async () => {
    const { user } = await search('/transfer ')
    expect(listed()).toEqual(['out'])
    expect(theRow().textContent).toContain('Dollars → Cash')
    await user.keyboard('$cash ')
    expect(listed()).toEqual(['into'])
    expect(theRow().textContent).toContain('From Dollars')
    expect(theRow().textContent).toContain('+1,950.00 TMT')
    expect(theRow().textContent).not.toContain('USD')
  })

  it('has the fee in its own currency beside the half that came in', async () => {
    stored.rows = exchange().map((part) => (part.id === 'out' ? part : { ...part, note: 'bank' }))
    await search('bank')
    expect(listed()).toEqual(['into'])
    expect(theRow().textContent).toContain('fee 1.00 USD')
  })

  it('is changed whole when it is found through one wallet', async () => {
    const { user } = await search('$cash {Enter}')
    await user.keyboard('{Enter}')
    act(() => useDetails.setState({ field: 'note' }))
    await user.keyboard('{Enter}rent{Enter}')
    expect(stored.changeTransfer).toHaveBeenCalledWith('t1', { note: 'rent' })
  })

  it('has its fee as a row of its own when only that matches, and Enter opens the transfer', async () => {
    const { user } = await search('/commission {Enter}')
    expect(listed()).toEqual(['fee'])
    expect(theRow().textContent).toContain('−1.00 USD')
    await user.keyboard('{Enter}')
    expect(details().getByRole('heading', { name: 'Transfer' })).toBeTruthy()
    expect(details().getByText('Amount in')).toBeTruthy()
  })

  it('keeps its details open when the fee they were opened from is removed', async () => {
    stored.changeTransfer.mockImplementation(() => {
      stored.rows = stored.rows.filter(({ id }) => id !== 'fee')
      changed.tell()
      return Promise.resolve({ out: exchange()[0], into: exchange()[1] })
    })
    const { user } = await search('/commission {Enter}')
    await user.keyboard('{Enter}')
    act(() => useDetails.setState({ field: 'fee' }))
    await user.keyboard('{Enter}')
    await user.clear(details().getByRole('textbox'))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(listed()).toEqual([]))
    expect(screen.getByRole('region', { name: 'Transaction' })).toBeTruthy()
  })

  it('has Down go on after the fee that was removed', async () => {
    stored.changeTransfer.mockImplementation(() => {
      stored.rows = stored.rows.filter(({ id }) => id !== 'fee')
      changed.tell()
      return Promise.resolve({ out: exchange()[0], into: exchange()[1] })
    })
    const fee = { categoryId: 'commission', amount: -100 }
    stored.rows = [
      row('newer', '2026-12-01', '', fee),
      ...exchange(),
      row('older', '2026-10-01', '', fee),
    ]
    const { user } = await search('/commission {Enter}')
    await user.keyboard('{ArrowDown}{Enter}')
    act(() => useDetails.setState({ field: 'fee' }))
    await user.keyboard('{Enter}')
    await user.clear(details().getByRole('textbox'))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(listed()).toEqual(['newer', 'older']))
    await user.keyboard('h{ArrowDown}')
    expect(useList.getState().chosen).toBe('older')
  })

  it('marks its row in the month after it was opened from its fee', async () => {
    useList.setState({ month: '2026-11' })
    const { user } = await search('/commission {Enter}')
    await user.keyboard('{Enter}')
    await user.click(chips()[0]!)
    expect(listed()).toEqual(['out'])
    expect(theRow().getAttribute('aria-pressed')).toBe('true')
  })
})

const receiptLine = (id: string, position: number, note: string) =>
  row(id, '2026-11-02', note, { receiptId: 'r1', position })
const receipt = () => within(list()).getByRole('button', { name: /lines?/ })

describe('a receipt among the matches', () => {
  beforeEach(() => {
    stored.rows = [
      receiptLine('tea', 1, 'tea'),
      receiptLine('milk', 2, 'milk'),
      receiptLine('green', 3, 'green tea'),
    ]
  })

  it('shows only its matching lines, unfolded, with the day’s total of them', async () => {
    await search('tea')
    expect(listed()).toEqual(['tea', 'green'])
    expect(receipt().textContent).toContain('2 lines')
    expect(receipt().textContent).toContain('−20.00 TMT')
    const day = screen.getByRole('region', { name: 'Monday 2 November 2026' })
    expect(within(day).getAllByText('−20.00 TMT')).toHaveLength(2)
  })

  it('can be folded, which the month and the next search do not take over', async () => {
    useList.setState({ month: '2026-11', unfolded: { r1: false } })
    const { user } = await search('tea')
    expect(listed()).toEqual(['tea', 'green'])
    await user.click(receipt())
    expect(listed()).toEqual([])
    expect(hasFocus(receipt())).toBe(true)
    await user.click(receipt())
    expect(listed()).toEqual(['tea', 'green'])
    await user.click(receipt())

    await comeBack(user, '{Escape}')
    expect(listed()).toEqual([])
    await user.click(receipt())
    expect(listed()).toEqual(['tea', 'milk', 'green'])
    await comeBack(user, 'tea')
    expect(listed()).toEqual(['tea', 'green'])
  })
})

const marked = (id: string, date: string, extra?: Partial<Row>) =>
  row(id, date, `about ${id}`, { toFinish: 1, ...extra })

const change = (id: string, changes: Partial<Row>) =>
  act(() => {
    stored.rows = stored.rows.map((one) => (one.id === id ? { ...one, ...changes } : one))
    changed.tell()
  })

/** Clears or sets the mark in the details of the row with the keyboard, and goes back. */
async function switchMark(user: ReturnType<typeof userEvent.setup>) {
  act(() => useDetails.setState({ field: 'finish' }))
  await user.keyboard('{Enter}{Enter}')
}

describe('the "to finish" list', () => {
  beforeEach(() => {
    stored.rows = [
      row('done', '2026-12-18', 'done'),
      marked('a', '2026-12-17'),
      marked('b', '2026-12-16'),
      marked('c', '2026-11-05'),
      marked('d', '2025-01-02'),
    ]
  })

  it('comes with prefix q in place of all filters, with the keyboard on the first match', async () => {
    const { user, router } = await search('/taxi #home-ag airp')
    await user.keyboard('{Escape}{Escape}')
    await user.keyboard(`${prefix}q`)
    expect(chipTexts()).toEqual(['to finish'])
    expect(listed()).toEqual(['a', 'b', 'c', 'd'])
    expect(focused()).toBe('transaction-a')
    await waitFor(() => expect(router.state.location.search).toEqual({ finish: ['yes'] }))
  })

  it('comes from the quick line and from the details of another transaction', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    expect(focused()).toBe('transaction-a')
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    await user.keyboard(`${prefix}q`)
    expect(focused()).toBe('transaction-a')
    expect(useList.getState().chosen).toBeUndefined()
  })

  it('comes from any other page', async () => {
    const { user, router } = await open('/wallets')
    await user.keyboard(`${prefix}q`)
    await waitFor(() => expect(focused()).toBe('transaction-a'))
    expect(chipTexts()).toEqual(['to finish'])
    expect(router.state.location.pathname).toBe('/')
  })

  it('waits for the answer before a row has the keyboard', async () => {
    const { user } = await open('/wallets')
    stored.late = true
    await user.keyboard(`${prefix}q`)
    await waitFor(() => expect(hasFocus(list())).toBe(true))
    stored.late = false
    act(() => changed.tell())
    expect(focused()).toBe('transaction-a')
  })

  it('is in the palette', async () => {
    const { user } = await open()
    await user.keyboard('{Meta>}k{/Meta}to finish{Enter}')
    await waitFor(() => expect(focused()).toBe('transaction-a'))
  })

  it('comes from a lone ? in the line, beside the other filters', async () => {
    await search('/taxi ? ')
    expect(chipTexts()).toEqual(['/Taxi', 'to finish'])
    expect(line().value).toBe('')
  })

  it('loses a line whose mark is cleared, with its details still open, and Down goes on', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-b')
    await switchMark(user)
    expect(listed()).toEqual(['a', 'c', 'd'])
    const details = screen.getByRole('region', { name: 'Transaction' })
    expect(within(details).getByText('about b')).toBeTruthy()

    await user.keyboard('h')
    expect(focused()).toBe('transaction-c')
    expect(within(details).getByText('about b')).toBeTruthy()
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-c')
    expect(useList.getState().chosen).toBe('c')

    await switchMark(user)
    await user.keyboard('h{ArrowDown}')
    expect(useList.getState().chosen).toBe('d')
  })

  it('has the keyboard on the current row of the month after Esc, not on the one it went on to', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await switchMark(user)
    await user.keyboard('h')
    expect(focused()).toBe('transaction-b')
    await user.keyboard('{Escape}')
    expect(listed()).toEqual(['done', 'a', 'b'])
    expect(useList.getState().chosen).toBe('a')
    expect(focused()).toBe('transaction-a')
  })

  it('goes with Up to the line before the one that left', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    act(() => useList.setState({ chosen: 'c' }))
    change('c', { toFinish: 0 })
    await user.keyboard('{ArrowUp}')
    expect(useList.getState().chosen).toBe('b')
  })

  it('goes on from a row that any other edit takes out of the list', async () => {
    const { user } = await search('/taxi {Enter}')
    act(() => useList.setState({ chosen: 'b' }))
    change('b', { categoryId: 'old-gym' })
    expect(listed()).toEqual(['done', 'a', 'c', 'd'])
    await user.keyboard('{ArrowDown}')
    expect(useList.getState().chosen).toBe('c')
  })

  it('goes on in a plain month too', async () => {
    const { user } = await open()
    await user.click(screen.getByRole('button', { name: /about a/ }))
    change('a', { date: '2026-10-01' })
    expect(listed()).toEqual(['done', 'b'])
    await user.keyboard('{ArrowDown}')
    expect(useList.getState().chosen).toBe('b')
  })

  it('starts at the first match of another search, and not where the old one was', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    act(() => useList.setState({ chosen: 'c' }))
    change('c', { toFinish: 0 })
    await comeBack(user, '/taxi{Enter}{Enter}')
    await user.keyboard('x')
    expect(selected()).toEqual(['a'])
  })

  it('keeps a line that was given a category', async () => {
    stored.rows = [marked('a', '2026-12-17', { categoryId: null })]
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    change('a', { categoryId: 'taxi' })
    expect(listed()).toEqual(['a'])
  })
})

describe('the URL', () => {
  it('has the filters, in place of the entry before', async () => {
    const { router } = await search('/taxi station{Enter}')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ category: ['taxi'], text: ['station'] }),
    )
    expect(router.history).toHaveLength(1)
  })

  it('brings them back after a reload', async () => {
    await open('/?category=["taxi"]&text=["station"]')
    expect(chipTexts()).toEqual(['/Taxi', '“station”'])
    expect(listed()).toEqual(['station'])
  })

  it('drops an id that no longer exists and what cannot be read', async () => {
    const { user, router } = await open('/?category=["gone","taxi"]&tag=5&colour=red')
    expect(chipTexts()).toEqual(['/Taxi'])
    await comeBack(user, '#home-ag ')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ category: ['taxi'], tag: ['home-ag'] }),
    )
  })

  it('shows the month when no filter is left', async () => {
    await open('/?category=["gone"]')
    expect(listed()).toEqual(['now'])
  })

  it('keeps them when a command of the page runs', async () => {
    const { user, router } = await search('/taxi {Escape}')
    await user.keyboard(`${prefix}n`)
    expect(chipTexts()).toEqual(['/Taxi'])
    expect(router.state.location.search).toEqual({ category: ['taxi'] })
  })

  it('is left out of the way of typed text that was not entered, on another page', async () => {
    const { router } = await search('airport')
    await act(() => router.navigate({ to: '/wallets' }))
    await act(() => router.navigate({ to: '/' }))
    expect(line().value).toBe('')
    expect(listed()).toEqual(['now'])
  })
})

const form = () => screen.queryByRole('region', { name: 'Advanced search' })
const field = (name: string) => within(form()!).getByRole<HTMLInputElement>('textbox', { name })
const formChips = () =>
  within(form()!)
    .queryAllByRole('button', { name: /^Remove / })
    .map(({ textContent }) => textContent)
/** In the suggestions of the field with the keyboard. */
const offered = () =>
  within(form()!)
    .queryAllByRole('option')
    .map(({ textContent }) => textContent)
const lineChips = () =>
  within(list())
    .queryAllByRole('button', { name: /^Remove / })
    .map(({ textContent }) => textContent)

/** The form, with the keyboard in one of its fields. */
async function openForm(name = 'Text', path?: string) {
  const { user, router } = await open(path)
  await user.keyboard(`${prefix}\\`)
  await waitFor(() => expect(form()).toBeTruthy())
  if (name !== 'Text') {
    act(() => field(name).focus())
  }
  return { user, router }
}

describe('coming to the advanced search', () => {
  it('has prefix \\ on the page', async () => {
    await openForm()
    expect(hasFocus(field('Text'))).toBe(true)
  })

  it('has it on any other page', async () => {
    const { router } = await openForm('Text', '/wallets')
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    expect(router.state.location.pathname).toBe('/')
  })

  it('leaves the keyboard to the line, when prefix / comes back to the page with the form open', async () => {
    const { user, router } = await openForm()
    await act(() => router.navigate({ to: '/wallets' }))
    await user.keyboard(`${prefix}/`)
    await waitFor(() => expect(hasFocus(line())).toBe(true))
    expect(form()).toBeTruthy()
  })

  it('has it in the Russian layout', async () => {
    const { user } = await open()
    await user.keyboard(prefix)
    fireEvent.keyDown(line(), { key: 'ё', code: 'Backslash' })
    expect(hasFocus(field('Text'))).toBe(true)
  })

  it('is in the palette', async () => {
    const { user } = await open()
    await user.keyboard('{Meta>}k{/Meta}advanced{Enter}')
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
  })

  it('comes and goes with the button at the end of the line', async () => {
    const { user } = await open()
    const button = screen.getByRole('button', { name: 'Advanced search' })
    await user.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(hasFocus(field('Text'))).toBe(true)
    await user.click(button)
    expect(form()).toBeNull()
    expect(focused()).toBe('transaction-now')
  })

  it('comes back to the open form from the line', async () => {
    const { user } = await openForm()
    await user.keyboard(`${prefix}/`)
    expect(hasFocus(line())).toBe(true)
    expect(form()).toBeTruthy()
    await user.keyboard(`${prefix}\\`)
    expect(hasFocus(field('Text'))).toBe(true)
  })

  it('keeps the value of a detail that was being edited', async () => {
    const { user } = await search('station{Enter}')
    act(() => useDetails.setState({ field: 'note' }))
    await user.keyboard('{Enter}{Enter}!')
    await user.keyboard(`${prefix}\\`)
    expect(hasFocus(field('Text'))).toBe(true)
    await waitFor(() => expect(stored.rows.find(({ id }) => id === 'station')?.note).toMatch('!'))
  })
})

describe('the fields of the advanced search', () => {
  it('show the filters of the line, and the line shows theirs', async () => {
    const { user } = await search('/taxi from:2026-03 >5 <50,5 period:2026-06..2026-11 ? station')
    await user.keyboard(`${prefix}\\`)
    expect(formChips()).toEqual(['“station”', 'Taxi'])
    expect(field('Date from').value).toBe('2026-03')
    expect(field('Date to').value).toBe('')
    expect(field('Amount from').value).toBe('5')
    expect(field('Amount to').value).toBe('50,5')
    expect(field('Period').value).toBe('2026-06..2026-11')
    const finish = within(form()!).getByRole<HTMLInputElement>('checkbox')
    expect(finish.checked).toBe(true)
    await user.click(finish)
    expect(lineChips()).toEqual([
      '/Taxi',
      'from:2026-03',
      '>5',
      '<50,5',
      'period:2026-06..2026-11',
      '“station”',
    ])
    expect(line().value).toBe('')
    await user.click(finish)
    expect(lineChips()).toContain('to finish')
  })

  it('are there for every filter', async () => {
    await openForm()
    const names = within(form()!)
      .getAllByRole('textbox')
      .map((input) => input.getAttribute('aria-label'))
    expect(names).toEqual([
      'Text',
      'Date from',
      'Date to',
      'Amount from',
      'Amount to',
      'Category',
      'Item',
      'Person',
      'Tag',
      'Event',
      'Shop',
      'Wallet',
      'Period',
    ])
    expect(within(form()!).getByRole('checkbox', { name: /to finish/ })).toBeTruthy()
  })

  it('leave a word of the line that is not read yet in the line', async () => {
    const { user } = await search('airport /zeb')
    await user.keyboard(`${prefix}\\`)
    act(() => field('Date from').focus())
    await user.keyboard('2026-03')
    expect(line().value).toBe('/zeb')
    expect(lineChips()).toEqual(['“airport”', 'from:2026-03'])
  })

  it('find text while it is typed, and make it a chip on Enter', async () => {
    const { user } = await openForm()
    await user.keyboard('airport g')
    expect(lineChips()).toEqual(['“airport g”'])
    expect(formChips()).toEqual([])
    expect(listed()).toEqual(['gym'])
    await user.keyboard('{Backspace}{Backspace}{Enter}')
    expect(formChips()).toEqual(['“airport”'])
    expect(field('Text').value).toBe('')
    expect(listed()).toEqual(['airport', 'gym'])
    expect(form()).toBeTruthy()
    await user.keyboard('a{Backspace}')
    expect(lineChips()).toEqual(['“airport”'])
  })

  it('make the text a chip when it is left', async () => {
    const { user } = await openForm()
    await user.keyboard('airport{Tab}')
    expect(formChips()).toEqual(['“airport”'])
    expect(hasFocus(field('Date from'))).toBe(true)
  })

  it('take several names from the suggestions, with Down to see all', async () => {
    const { user } = await openForm('Category')
    expect(screen.queryByRole('listbox')).toBeNull()
    await user.keyboard('{ArrowDown}')
    expect(offered()).toEqual(['Taxi', 'Gym', 'Correction', 'Transfer', 'Commission', 'Food'])
    await user.keyboard('{ArrowDown}{Enter}')
    expect(formChips()).toEqual(['Gym'])
    expect(offered()).toEqual([])
    await user.keyboard('t')
    expect(offered()).toEqual(['Taxi', 'Transfer', 'Correction'])
    await user.keyboard('{Tab}')
    expect(formChips()).toEqual(['Gym', 'Taxi'])
    expect(lineChips()).toEqual(['/Gym', '/Taxi'])
    expect(hasFocus(field('Category'))).toBe(true)
  })

  it('show all names with Down, however many there are', async () => {
    stored.tags = Array.from({ length: 20 }, (_, at) => ({ id: `t${at}`, name: `tag ${at}` }))
    const { user } = await openForm('Tag')
    await user.keyboard('{ArrowDown}')
    expect(offered()).toHaveLength(20)
  })

  it('take a name with the mouse', async () => {
    const { user } = await openForm()
    await user.click(field('Wallet'))
    await user.click(screen.getByRole('option', { name: 'Old card' }))
    expect(lineChips()).toEqual(['$Old card'])
    expect(listed()).toEqual(['gym'])
  })

  it('say when no name matches, and Enter does not leave the form', async () => {
    const { user } = await openForm('Category')
    await user.keyboard('zebra{Enter}')
    expect(screen.getByText('No category “zebra”.')).toBeTruthy()
    expect(hasFocus(field('Category'))).toBe(true)
    await user.keyboard('{Escape}')
    expect(field('Category').value).toBe('')
    expect(form()).toBeTruthy()
  })

  it('have the keys of the chips of the line', async () => {
    const { user } = await openForm('Category')
    await user.keyboard('taxi{Enter}gym{Enter}corr{Enter}{Backspace}')
    const chip = (name: string) => within(form()!).getByRole('button', { name: `Remove ${name}` })
    expect(hasFocus(chip('Correction'))).toBe(true)
    await user.keyboard('{ArrowLeft}{Delete}')
    expect(formChips()).toEqual(['Taxi', 'Correction'])
    expect(hasFocus(chip('Taxi'))).toBe(true)
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(hasFocus(field('Category'))).toBe(true)
    await user.keyboard('{ArrowLeft}{Escape}')
    expect(hasFocus(field('Category'))).toBe(true)
    await user.keyboard('{ArrowLeft}{Enter}{Backspace}')
    expect(formChips()).toEqual([])
    expect(lineChips()).toEqual([])
    expect(form()).toBeTruthy()
  })

  it('apply a date as soon as it can be read, and say when it cannot', async () => {
    const { user } = await openForm('Date from')
    await user.keyboard('2026-10')
    expect(lineChips()).toEqual(['from:2026-10'])
    expect(listed()).toEqual(['now', 'airport'])
    await user.keyboard('-40')
    expect(lineChips()).toEqual([])
    expect(screen.queryByText(/^Type a real day/)).toBeNull()
    await user.keyboard('{Enter}')
    expect(
      screen.getByText('Type a real day or month, such as 2026-10-15 or 2026-10.'),
    ).toBeTruthy()
    expect(hasFocus(field('Date from'))).toBe(true)
  })

  it('follow a limit that is changed in the line', async () => {
    const { user } = await openForm('Amount from')
    await user.keyboard('50')
    await comeBack(user, '>70 ')
    expect(field('Amount from').value).toBe('70')
    await user.keyboard('{Backspace}{Backspace}')
    expect(field('Amount from').value).toBe('')
  })
})

describe('leaving the advanced search', () => {
  it('goes to the matches with Enter when there is nothing to take', async () => {
    const { user } = await openForm()
    await user.keyboard('airport{Enter}{Enter}')
    expect(form()).toBeNull()
    expect(focused()).toBe('transaction-airport')
    expect(lineChips()).toEqual(['“airport”'])
  })

  it('goes there with Enter in a field of one value', async () => {
    const { user } = await openForm('Date from')
    await user.keyboard('2026-12{Enter}')
    expect(form()).toBeNull()
    expect(focused()).toBe('transaction-now')
  })

  it('goes there with the button', async () => {
    const { user } = await openForm()
    await user.keyboard('station')
    await user.click(screen.getByRole('button', { name: 'Go to the matches' }))
    expect(form()).toBeNull()
    expect(focused()).toBe('transaction-station')
  })

  it('goes there with Esc, which closes the suggestions first', async () => {
    const { user } = await openForm('Category')
    await user.keyboard('{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(form()).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(form()).toBeNull()
    expect(focused()).toBe('transaction-now')
  })

  it('shows the list again on a phone', async () => {
    const { user } = await openForm()
    expect(useList.getState().paneOpen).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Back to the list' }))
    expect(useList.getState().paneOpen).toBe(false)
    expect(form()).toBeNull()
  })

  it('does not come from "Clear all", which removes every filter and what was typed', async () => {
    const { user } = await search('/taxi airp')
    await user.keyboard(`${prefix}\\`)
    act(() => field('Date from').focus())
    await user.keyboard('2026-1x')
    await user.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(lineChips()).toEqual([])
    expect(line().value).toBe('')
    expect(field('Date from').value).toBe('')
    expect(listed()).toEqual(['now'])
    expect(form()).toBeTruthy()
  })
})

const shownDetails = () => screen.queryByRole('region', { name: 'Transaction' })

describe('the right pane with the advanced search', () => {
  it('keeps the form while the list is walked, and Enter on a row shows its details', async () => {
    const { user } = await openForm()
    await user.keyboard('airport')
    await comeBack(user, '{Escape}')
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(useList.getState().chosen).toBe('gym')
    expect(form()).toBeTruthy()
    expect(shownDetails()).toBeNull()

    await user.keyboard('{Enter}')
    expect(form()).toBeNull()
    expect(within(shownDetails()!).getByText('Airport gym')).toBeTruthy()
    const current = within(shownDetails()!).getByRole('gridcell', { selected: true })
    expect(hasFocus(current)).toBe(true)
  })

  it('shows the details of a row that is clicked', async () => {
    const { user } = await openForm()
    await user.click(screen.getByRole('button', { name: /this month/ }))
    expect(form()).toBeNull()
    expect(shownDetails()).toBeTruthy()
  })

  it('gives its place to the add pane', async () => {
    const { user } = await openForm()
    await user.keyboard(`${prefix}n`)
    expect(form()).toBeNull()
    expect(hasFocus(screen.getByRole('textbox', { name: 'Quick line' }))).toBe(true)
  })

  it('does not delete the transaction that it covers', async () => {
    const { user } = await search('station{Enter}{ArrowDown}')
    expect(useList.getState().chosen).toBe('station')
    await user.keyboard(`${prefix}\\${prefix}d`)
    expect(vi.mocked(deleteTransaction)).not.toHaveBeenCalled()
    expect(form()).toBeTruthy()
  })
})

/** The ids of the rows whose checkbox is checked, or nothing while no row has one. */
const selected = () => {
  const boxes = within(list()).queryAllByRole<HTMLInputElement>('checkbox')
  return boxes.length === 0
    ? undefined
    : boxes.flatMap((box) =>
        box.checked ? (box.getAttribute('aria-labelledby') ?? '').replace('transaction-', '') : [],
      )
}
const selection = () => screen.getByRole('region', { name: 'Selection' })
const summary = () => ({
  count: within(selection()).getByRole('heading').textContent,
  sum: within(selection()).getByLabelText('Sum').textContent,
})
const button = (name: string) => within(selection()).getByRole('button', { name })
const rightPane = () =>
  ['Selection', 'Transaction', 'Add'].filter((name) =>
    // The add pane is only hidden, by a class.
    screen.queryByRole('region', { name })?.matches(':not(.hidden), .lg\\:block'),
  )
const ride = (id: string) => screen.getByRole('button', { name: new RegExp(`ride ${id}`) })

describe('selecting', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a', { amount: -500 }),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c', { toFinish: 1 }),
      row('old', '2026-03-04', 'ride old'),
    ]
  })

  it('toggles the current row with x, in a plain month, and shows the number and the sum', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    expect(selected()).toBeUndefined()
    await user.keyboard('x')
    expect(selected()).toEqual(['a'])
    expect(summary()).toEqual({ count: '1 selected', sum: '−5.00 TMT' })
    await user.keyboard('{ArrowDown}x')
    expect(selected()).toEqual(['a', 'b'])
    expect(summary()).toEqual({ count: '2 selected', sum: '−15.00 TMT' })
    await user.keyboard('x{ArrowUp}x')
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Transaction'])
  })

  it('extends with Shift and an arrow', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-old')
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(selected()).toEqual(['a', 'b', 'c', 'old'])
  })

  it('takes every row of the month with prefix a, from the add pane too', async () => {
    const { user } = await open()
    expect(rightPane()).toEqual(['Add'])
    await user.keyboard(`${prefix}a`)
    expect(selected()).toEqual(['a', 'b', 'c'])
    expect(rightPane()).toEqual(['Selection'])
    expect(focused()).toBe('transaction-a')
  })

  it('takes every match with prefix a, also those not drawn', async () => {
    stored.rows = Array.from({ length: 130 }, (_, at) => {
      const date = new Date(Date.UTC(2026, 11, 18 - at)).toISOString().slice(0, 10)
      return row(`t${at}`, date, 'ride')
    })
    const { user } = await search('ride')
    await user.keyboard(`${prefix}a`)
    expect(summary()).toEqual({ count: '130 selected', sum: '−1,300.00 TMT' })
    expect(selected()).toHaveLength(60)
  })

  it('waits for the answer of a search before it takes them all', async () => {
    const { user } = await open()
    stored.late = true
    await user.keyboard(`${prefix}/old`)
    await user.keyboard(`${prefix}a`)
    expect(selected()).toBeUndefined()
    stored.late = false
    act(() => changed.tell())
    expect(selected()).toEqual(['old'])
  })

  it('works with the checkboxes, and with Cmd or Shift and a click', async () => {
    const { user } = await open()
    await user.keyboard('{Meta>}')
    await user.click(ride('b'))
    await user.keyboard('{/Meta}')
    expect(selected()).toEqual(['b'])
    await user.keyboard('{Shift>}')
    await user.click(ride('c'))
    await user.keyboard('{/Shift}')
    expect(selected()).toEqual(['b', 'c'])
    await user.click(within(list()).getAllByRole('checkbox')[0]!)
    expect(selected()).toEqual(['a', 'b', 'c'])
    await user.keyboard('{ArrowUp}x')
    expect(selected()).toEqual(['a', 'c'])
    await user.click(ride('a'))
    expect(selected()).toEqual(['a', 'c'])
  })

  it('takes all listed lines on the row of a receipt, which a click with Cmd does not fold', async () => {
    stored.rows = [
      receiptLine('tea', 1, 'tea'),
      receiptLine('milk', 2, 'milk'),
      receiptLine('green', 3, 'green tea'),
    ]
    const { user } = await search('tea{Enter}')
    await user.keyboard('x')
    expect(summary()).toEqual({ count: '2 selected', sum: '−20.00 TMT' })
    await user.keyboard('{ArrowDown}x')
    const [ofReceipt] = within(list()).getAllByRole<HTMLInputElement>('checkbox')
    expect(ofReceipt!.checked).toBe(false)
    expect(ofReceipt!.indeterminate).toBe(true)
    await user.keyboard('{Meta>}')
    await user.click(receipt())
    await user.keyboard('{/Meta}')
    expect(ofReceipt!.checked).toBe(true)
    expect(listed()).toEqual(['tea', 'green'])
  })

  it('counts a transfer with its fee as one', async () => {
    stored.rows = [...exchange(), row('a', '2026-11-01', '')]
    const { user } = await search('from:2026-11{Enter}')
    await user.keyboard('x')
    expect(selected()).toEqual(['out'])
    expect(summary()).toEqual({ count: '1 selected', sum: '−19.50 TMT' })
    await user.keyboard(`${prefix}a`)
    expect(summary()).toEqual({ count: '2 selected', sum: '−29.50 TMT' })
  })

  it('is cleared with Esc before the search is', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard('xx')
    await user.keyboard('x{Escape}')
    expect(selected()).toBeUndefined()
    expect(chips()).toHaveLength(1)
    await user.keyboard('{Escape}')
    expect(chips()).toEqual([])
  })

  it('is cleared with the button, and the keyboard goes back to the list', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.click(button('Clear selection'))
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Add'])
    expect(focused()).toBe('transaction-a')
  })

  it('has Enter go to the selection and Esc back to the list, which clears nothing', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard('{Enter}')
    expect(hasFocus(selection())).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('goes when the add pane is opened', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}n`)
    expect(selected()).toBeUndefined()
    expect(rightPane()).toEqual(['Add'])
  })

  it.each([
    ['a filter', (user: ReturnType<typeof userEvent.setup>) => comeBack(user, 'ride')],
    [
      'the wallet',
      (user: ReturnType<typeof userEvent.setup>) =>
        user.selectOptions(screen.getByLabelText('Wallet shown'), 'cash'),
    ],
    ['the month', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('[[]')],
  ])('is cleared when %s changes', async (_name, make) => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await make(user)
    expect(listed()).toContain('a')
    expect(selected()).toBeUndefined()
  })

  it('is left by a row that leaves the list, also when it comes back', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    change('b', { date: '2026-10-01' })
    expect(summary().count).toBe('2 selected')
    change('b', { date: '2026-12-17' })
    expect(selected()).toEqual(['a', 'c'])
  })
})

describe('selecting with the advanced search open', () => {
  beforeEach(() => {
    stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
  })

  it.each([
    ['x', 'x', ['a']],
    ['Shift with an arrow', '{Shift>}{ArrowDown}{/Shift}', ['a', 'b']],
    ['prefix a', `${prefix}a`, ['a', 'b']],
  ])('closes the form with %s, and shows the selection', async (_name, keys, ids) => {
    const { user } = await openForm()
    await user.keyboard(`${prefix}1`)
    expect(form()).toBeTruthy()
    await user.keyboard(keys)
    expect(form()).toBeNull()
    expect(selected()).toEqual(ids)
    expect(rightPane()).toEqual(['Selection'])
  })

  it('has the form over the selection, where prefix d deletes nothing', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    expect(rightPane()).toEqual([])
    await user.keyboard(`${prefix}d`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(rightPane()).toEqual(['Selection'])
    expect(selected()).toEqual(['a', 'b'])
  })

  it('shows the selection with Enter on a row', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{Enter}')
    expect(rightPane()).toEqual(['Selection'])
    await user.keyboard('{Enter}')
    expect(hasFocus(selection())).toBe(true)
  })
})

describe('deleting the selection', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a'),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
      row('d', '2026-12-15', 'ride d'),
    ]
    const before = stored.rows
    stored.deleteMany.mockReset()
    stored.deleteMany.mockImplementation((ids: string[]) => {
      const rows = stored.rows.filter(({ id }) => ids.includes(id))
      stored.rows = stored.rows.filter(({ id }) => !ids.includes(id))
      changed.tell()
      return Promise.resolve({
        transactions: rows.map(({ id }) => ({ row: { id }, receipt: undefined })),
        transfers: [],
      })
    })
    stored.restoreMany.mockReset()
    stored.restoreMany.mockImplementation(() => {
      stored.rows = before
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has prefix d and one undo, and the keyboard goes to the row after them', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}')
    await user.keyboard(`${prefix}d`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['b', 'c'])
    expect(listed()).toEqual(['a', 'd'])
    expect(focused()).toBe('transaction-d')
    expect(selected()).toBeUndefined()
    const { message } = useUndoStore.getState()
    expect(message?.text).toBe('2 transactions deleted.')
    await act(() => message!.action!())
    expect(listed()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('goes to the row before when none is after them', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    await user.keyboard('{ArrowDown}{ArrowDown}{Shift>}{ArrowDown}{/Shift}')
    await user.keyboard(`${prefix}d`)
    expect(focused()).toBe('transaction-b')
  })

  it('has a button, and the list keeps the keyboard when nothing is left', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.click(button('Delete'))
    expect(listed()).toEqual([])
    expect(rightPane()).toEqual(['Add'])
    expect(hasFocus(list())).toBe(true)
  })

  it('keeps the selection when the database refuses', async () => {
    stored.deleteMany.mockRejectedValue(new IntegrityError('The transaction no longer exists.'))
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}d`)
    expect(useUndoStore.getState().message?.text).toBe('The transaction no longer exists.')
    expect(selected()).toEqual(['a', 'b', 'c', 'd'])
  })
})

const refusal = (id: string, reason: string) => ({ id, reason })
const category = () =>
  within(selection()).getByRole<HTMLInputElement>('textbox', { name: 'Category' })

/** Everything the list has is selected, and the keyboard is in the form. */
async function openChange(typed = '', path?: string) {
  const { user } = await open(path)
  await user.keyboard(`${prefix}a`)
  await user.keyboard(`${prefix}e`)
  if (typed) {
    await user.keyboard(typed)
  }
  return user
}
/** In the suggestions of the change form. */
const suggested = () =>
  within(within(selection()).getByRole('listbox', { name: 'Suggestions' }))
    .getAllByRole('option')
    .map(({ textContent }) => textContent)

const choose = async (user: Awaited<ReturnType<typeof openChange>>, name: string) => {
  await user.selectOptions(within(selection()).getByRole('combobox', { name: 'Field' }), name)
  await user.keyboard('{Tab}')
}
const lastChange = () => stored.changeMany.mock.lastCall
const messageText = () => useUndoStore.getState().message?.text

describe('changing the selection', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a'),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
    ]
    stored.changeMany.mockReset()
    stored.changeMany.mockImplementation((ids: string[], change: object) => {
      const before = stored.rows
      stored.rows = before.map((one) => (ids.includes(one.id) ? { ...one, ...change } : one))
      changed.tell()
      const after = before.filter(({ id }) => ids.includes(id))
      return Promise.resolve({
        refusals: [],
        changed: after.map(({ id, transferId }) => ({
          before,
          after: { row: { id, transfer_id: transferId } },
        })),
      })
    })
    stored.undoChangeMany.mockReset()
    stored.undoChangeMany.mockImplementation((rows: { before: Row[] }[]) => {
      stored.rows = rows[0]!.before
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has prefix e, the suggestions and Enter, and goes back to the list', async () => {
    const user = await openChange('fo')
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Enter}')
    expect(category().value).toBe('Food')
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(stored.changeMany).toHaveBeenCalledExactlyOnceWith(['a', 'b', 'c'], {
      categoryId: 'food',
    })
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
    expect(category().value).toBe('')
  })

  it('has one undo, which brings the selection back too', async () => {
    const user = await openChange('fo{Enter}', '/?category=taxi')
    await user.click(button('Change 3'))
    expect(listed()).toEqual([])
    expect(rightPane()).toEqual(['Add'])
    expect(hasFocus(list())).toBe(true)
    const { message } = useUndoStore.getState()
    expect(message?.text).toBe('Category changed on 3 transactions.')
    stored.unread = true
    await act(() => message!.action!())
    stored.unread = false
    act(() => changed.tell())
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('does not bring the selection back to another list', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    const { message } = useUndoStore.getState()
    await user.keyboard('[[]')
    await act(() => message!.action!())
    expect(stored.undoChangeMany).toHaveBeenCalled()
    expect(useSelection.getState().ids).toEqual([])
  })

  it('says why an undo was refused, and leaves the selection', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    stored.undoChangeMany.mockRejectedValue(new IntegrityError('Some have changed since.'))
    await act(() => useUndoStore.getState().message!.action!())
    expect(useUndoStore.getState().message?.text).toBe('Not undone. Some have changed since.')
    expect(selected()).toBeUndefined()
  })

  it('says so when all of them have the category already', async () => {
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
    await openChange('taxi{Enter}{Enter}')
    expect(useUndoStore.getState().message).toMatchObject({
      text: 'They have this category already.',
      action: undefined,
    })
  })

  it('offers only what can be given, and refuses a name that is not there', async () => {
    const user = await openChange('{ArrowDown}')
    expect(suggested()).toEqual(['Taxi', 'Commission', 'Food'])
    await user.keyboard('zoo{Enter}')
    expect(within(selection()).getByText('No category “zoo”.')).toBeTruthy()
    expect(button('Change 3')).toHaveProperty('disabled', true)
    expect(stored.changeMany).not.toHaveBeenCalled()
  })

  it('goes back to the list with Esc, which closes the suggestions first', async () => {
    const user = await openChange('fo{Escape}')
    expect(within(selection()).queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Escape}')
    expect(focused()).toBe('transaction-a')
    expect(selected()).toEqual(['a', 'b', 'c'])
  })

  it('has one line per reason when some refuse, and one button deselects those', async () => {
    const transfer = 'A transfer has no category to change.'
    const debt = 'A debt transaction stays in Debt.'
    stored.rows = [...exchange(), ...stored.rows]
    stored.changeMany.mockResolvedValueOnce({
      refusals: [
        refusal('out', transfer),
        refusal('into', transfer),
        refusal('fee', transfer),
        refusal('a', debt),
      ],
      changed: [],
    })
    const user = await openChange('fo{Enter}{Enter}', '/?from=2026-11')
    expect(useUndoStore.getState().message).toBeUndefined()
    const alert = within(screen.getByRole('alert'))
    expect(alert.getByText('Nothing changed: 2 of 4 cannot take this.')).toBeTruthy()
    expect(alert.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      `1 × ${transfer}`,
      `1 × ${debt}`,
    ])
    await user.click(button('Deselect those'))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(hasFocus(category())).toBe(true)
    await user.keyboard('{Enter}')
    expect(stored.changeMany).toHaveBeenLastCalledWith(['b', 'c'], { categoryId: 'food' })
  })

  it('goes back to the list when all of them refuse and are deselected', async () => {
    stored.changeMany.mockResolvedValue({
      refusals: ['a', 'b', 'c'].map((id) => refusal(id, 'No.')),
      changed: [],
    })
    const user = await openChange('fo{Enter}{Enter}')
    await user.click(button('Deselect those'))
    expect(selected()).toBeUndefined()
    expect(useList.getState().paneOpen).toBe(false)
    expect(focused()).toBe('transaction-a')
  })

  it('closes the advanced search that covers it', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    await waitFor(() => expect(hasFocus(field('Text'))).toBe(true))
    await user.keyboard(`${prefix}e`)
    expect(form()).toBeNull()
    expect(hasFocus(category())).toBe(true)
  })

  it('has prefix e only while something is selected', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}e`)
    expect(rightPane()).toEqual(['Add'])
  })

  it('offers every field that many can take', async () => {
    await openChange()
    const names = within(within(selection()).getByRole('combobox', { name: 'Field' }))
      .getAllByRole('option')
      .map(({ textContent }) => textContent)
    expect(names).toEqual([
      'Category',
      'Wallet',
      'Item',
      'Date',
      'Event',
      'Shop',
      'Period',
      'Note',
      'To finish',
      'Add a tag',
      'Remove a tag',
      'Add a person',
      'Remove a person',
    ])
  })

  it('has the suggestions of the chosen field, without what is archived', async () => {
    const user = await openChange('foo')
    await choose(user, 'Wallet')
    const input = within(selection()).getByRole<HTMLInputElement>('textbox', { name: 'Wallet' })
    expect(hasFocus(input)).toBe(true)
    expect(input.value).toBe('')
    await user.keyboard('{ArrowDown}')
    expect(suggested()).toEqual(['Cash', 'Dollars'])
    await user.keyboard('do{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { walletId: 'usd' }])
    expect(messageText()).toBe('Wallet changed on 3 transactions.')
  })

  it('adds a tag, and removes one', async () => {
    const user = await openChange()
    await choose(user, 'Add a tag')
    await user.keyboard('ho{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { addTagId: 'home-ag' }])
    expect(messageText()).toBe('Tag added to 3 transactions.')
    await user.keyboard(`${prefix}e`)
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
    await choose(user, 'Remove a tag')
    await user.keyboard('ho{Enter}{Enter}')
    expect(lastChange()).toEqual([['a', 'b', 'c'], { removeTagId: 'home-ag' }])
    expect(messageText()).toBe('None of them has this tag.')
  })

  it('takes a period, and says what is wrong with one only when it is entered', async () => {
    const user = await openChange()
    await choose(user, 'Period')
    await user.keyboard('2026-1')
    expect(within(selection()).queryByText(/Type months/)).toBeNull()
    await user.keyboard('{Enter}')
    expect(within(selection()).getByText(/Type months/)).toBeTruthy()
    expect(stored.changeMany).not.toHaveBeenCalled()
    await user.keyboard('0{Enter}')
    expect(lastChange()?.[1]).toEqual({ periodStart: '2026-10', periodEnd: '2026-10' })
  })

  it('gives a new note, and empties the note with a button of its own', async () => {
    const user = await openChange()
    await choose(user, 'Note')
    expect(button('Change 3')).toHaveProperty('disabled', true)
    await user.keyboard('for guests{Enter}')
    expect(lastChange()?.[1]).toEqual({ note: 'for guests' })
    await user.click(button('Empty the note'))
    expect(lastChange()?.[1]).toEqual({ note: '' })
    expect(messageText()).toBe('Note emptied on 3 transactions.')
  })

  it('gives a date and the mark', async () => {
    const user = await openChange()
    await choose(user, 'Date')
    fireEvent.change(within(selection()).getByLabelText('Date'), {
      target: { value: '2026-12-03' },
    })
    await user.click(button('Change 3'))
    expect(lastChange()?.[1]).toEqual({ date: '2026-12-03' })
    await choose(user, 'To finish')
    expect(button('Change 3')).toHaveProperty('disabled', true)
    await user.selectOptions(within(selection()).getByRole('combobox', { name: 'To finish' }), 'No')
    await user.click(button('Change 3'))
    expect(lastChange()?.[1]).toEqual({ toFinish: false })
  })

  it('keeps the keyboard in the list when all rows go to another day together', async () => {
    stored.rows = stored.rows.map((one) => ({ ...one, date: '2026-12-16' }))
    const user = await openChange()
    await choose(user, 'Date')
    fireEvent.change(within(selection()).getByLabelText('Date'), {
      target: { value: '2026-12-03' },
    })
    await user.click(button('Change 3'))
    expect(focused()).toBe('transaction-a')
    await act(() => useUndoStore.getState().message!.action!())
    expect(focused()).toBe('transaction-a')
  })

  it('counts a transfer once in the message', async () => {
    stored.rows = [...exchange(), ...stored.rows]
    const user = await openChange('', '/?from=2026-11')
    await choose(user, 'Note')
    await user.keyboard('new{Enter}')
    expect(messageText()).toBe('Note changed on 4 transactions.')
  })

  it('is in the palette', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}a`)
    await user.keyboard('{Meta>}k{/Meta}selected change{Enter}')
    await waitFor(() => expect(hasFocus(category())).toBe(true))
  })
})

const deletion = () => vi.mocked(deleteTransaction)
type User = ReturnType<typeof userEvent.setup>

async function openSearchForm(user: User, typed: string) {
  await user.keyboard(`${prefix}\\`)
  await user.keyboard(typed)
}

/** With the transaction of this month chosen, its row having the keyboard. */
async function openChosen() {
  const { user, router } = await open()
  await user.click(screen.getByRole('button', { name: /this month/ }))
  expect(useList.getState().chosen).toBe('now')
  return { user, router }
}

describe('what prefix d deletes after the list has changed', () => {
  beforeEach(() => {
    deletion().mockReset()
    deletion().mockImplementation((id) => {
      stored.rows = stored.rows.filter((one) => one.id !== id)
      changed.tell()
      return Promise.resolve({ row: { id } } as never)
    })
  })

  it.each<[string, (user: User) => Promise<void>]>([
    ['the line', (user) => comeBack(user, 'airport{Enter}')],
    ['the line that still has the keyboard', (user) => comeBack(user, 'airport')],
    ['the line, left with Down', (user) => comeBack(user, 'airport{ArrowDown}')],
    [
      'the line, left with the mouse',
      async (user) => {
        await comeBack(user, 'airport')
        await user.click(screen.getByRole('region', { name: 'Total of the matches' }))
      },
    ],
    ['the advanced search', (user) => openSearchForm(user, 'airport{Enter}{Enter}')],
    ['the month', (user) => user.keyboard('[[')],
    [
      'the month, with the mouse',
      (user) => user.click(screen.getByRole('button', { name: 'Last month' })),
    ],
    ['the wallet', (user) => user.selectOptions(screen.getByLabelText('Wallet shown'), 'usd')],
    ['the "to finish" list', (user) => user.keyboard(`${prefix}q`)],
  ])('is not a transaction that the list does not have after %s', async (_name, go) => {
    const { user } = await openChosen()
    await go(user)
    expect(listed()).not.toContain('now')
    await user.keyboard(`${prefix}d`)
    expect(deletion()).not.toHaveBeenCalled()
    await user.keyboard('{Meta>}k{/Meta}Transaction: delete{Enter}{Escape}{Escape}')
    expect(deletion()).not.toHaveBeenCalled()
    expect(shownDetails()).toBeNull()
  })

  it('is not one that the filters in the URL leave out', async () => {
    useList.setState({ chosen: 'now' })
    await open('/?text=airport')
    expect(useList.getState().chosen).toBeUndefined()
  })

  it('is nothing until it is known what the search has', async () => {
    const { user } = await openChosen()
    stored.late = true
    await comeBack(user, 'airport{Enter}')
    await user.keyboard(`${prefix}d`)
    expect(deletion()).not.toHaveBeenCalled()
    stored.late = false
    act(() => changed.tell())
    expect(useList.getState().chosen).toBeUndefined()
  })

  it('is the chosen one while the new list has it', async () => {
    const { user } = await openChosen()
    await comeBack(user, 'this{Enter}')
    expect(focused()).toBe('transaction-now')
    await user.keyboard(`${prefix}d`)
    expect(deletion()).toHaveBeenCalledExactlyOnceWith('now')
  })

  it('is still the transfer when the new list has another part of it', async () => {
    stored.rows = exchange()
    useList.setState({ chosen: 'fee', month: '2026-11' })
    await search('$cash {Enter}')
    expect(useList.getState().chosen).toBe('fee')
  })
})

describe('the first arrow in a list with nothing chosen', () => {
  beforeEach(() => {
    stored.rows = ['a', 'b', 'c'].map((id, at) =>
      row(id, `2026-12-${18 - at}`, `ride ${id}`, { toFinish: 1 }),
    )
  })

  it.each([
    ['a search', '/', 'ride{Enter}'],
    ['prefix q', 'q', ''],
    ['prefix 1', '1', ''],
  ])('goes on from the row with the keyboard after %s', async (_name, key, typed) => {
    const { user } = await open()
    await user.keyboard(`${prefix}${key}`)
    if (typed) {
      await user.keyboard(typed)
    }
    expect(focused()).toBe('transaction-a')
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('transaction-b')
  })

  it('selects two rows with Shift', async () => {
    const { user } = await search('ride{Enter}')
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}')
    expect(focused()).toBe('transaction-b')
    expect(selected()).toEqual(['a', 'b'])
  })
})

it.each<[string, (user: User) => Promise<void>]>([
  ['prefix n', (user) => user.keyboard(`${prefix}n`)],
  ['the button', (user) => user.click(screen.getByRole('button', { name: 'Add' }))],
  ['prefix 3', (user) => user.keyboard(`${prefix}3`)],
  ['a new row', (user) => user.keyboard('{Alt>}r{/Alt}')],
])('comes back to the month after %s during a search', async (_name, add) => {
  const { user } = await open()
  await user.keyboard(`${prefix}1`)
  await user.keyboard('[[[[')
  await comeBack(user, 'station{Enter}')
  await add(user)
  await user.keyboard(`${prefix}1`)
  await user.keyboard('{Escape}')
  expect(chips()).toEqual([])
  expect(useList.getState().month).toBe('2026-10')
})

const undoIt = () => act(() => useUndoStore.getState().message!.action!())

describe('the selection that an undo brings back', () => {
  beforeEach(() => {
    stored.rows = [
      row('a', '2026-12-18', 'ride a', { categoryId: 'food' }),
      row('b', '2026-12-17', 'ride b'),
      row('c', '2026-12-16', 'ride c'),
    ]
    stored.deleteMany.mockResolvedValue({ transactions: [], transfers: [] })
    stored.changeMany.mockReset()
    stored.changeMany.mockImplementation(() => {
      const written = stored.rows.filter(({ categoryId }) => categoryId === 'taxi')
      stored.rows = stored.rows.map((one) => ({ ...one, categoryId: 'food' }))
      changed.tell()
      return Promise.resolve({
        refusals: [],
        changed: written.map(({ id }) => ({ after: { row: { id, transfer_id: null } } })),
      })
    })
    stored.undoChangeMany.mockReset()
    stored.undoChangeMany.mockImplementation((written: { after: { row: { id: string } } }[]) => {
      const ids = new Set(written.map(({ after }) => after.row.id))
      stored.rows = stored.rows.map((one) =>
        ids.has(one.id) ? { ...one, categoryId: 'taxi' } : one,
      )
      changed.tell()
      return Promise.resolve()
    })
  })

  it('has no row that has left the list since, so prefix d deletes only what shows', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    change('a', { date: '2026-10-01' })
    await undoIt()
    expect(summary().count).toBe('2 selected')
    await user.keyboard(`${prefix}d`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['b', 'c'])
  })

  it('does not take such a row when it comes back later', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    change('a', { date: '2026-10-01' })
    await undoIt()
    change('a', { date: '2026-12-18' })
    expect(selected()).toEqual(['b', 'c'])
  })

  it('has nothing while none of its rows is listed, and then prefix d deletes nothing', async () => {
    const user = await openChange('fo{Enter}{Enter}')
    await user.keyboard('{Escape}')
    act(() => {
      stored.rows = stored.rows.map((one) => ({ ...one, date: '2026-10-01' }))
      changed.tell()
    })
    await undoIt()
    expect(useSelection.getState().ids).toEqual([])
    await user.keyboard(`${prefix}d`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
  })

  it('gives way to what is selected before its rows are back', async () => {
    const user = await openChange('fo{Enter}{Enter}', '/?category=taxi&category=food')
    await user.keyboard('{Escape}')
    const { rows } = stored
    act(() => {
      stored.rows = rows.filter(({ id }) => id === 'a')
      changed.tell()
    })
    await undoIt()
    await user.keyboard('{Escape}')
    act(() => {
      stored.rows = rows
      changed.tell()
    })
    expect(selected()).toBeUndefined()
  })
})

/** An answer of the database that the test gives when it wants. */
function held<T>() {
  const { promise, resolve } = Promise.withResolvers<T>()
  return { promise, answer: (value: T) => act(async () => resolve(await Promise.resolve(value))) }
}
const gone = (...ids: string[]) => {
  stored.rows = stored.rows.filter(({ id }) => !ids.includes(id))
  changed.tell()
  return { transactions: ids.map((id) => ({ row: { id }, receipt: undefined })), transfers: [] }
}

describe('a delete that is still running', () => {
  beforeEach(() => {
    stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
    stored.changeMany.mockReset()
    deletion().mockReset()
  })

  it.each<[string, (user: User) => Promise<void>]>([
    ['prefix d', (user) => user.keyboard(`${prefix}d`)],
    ['the button', (user) => user.click(button('Delete'))],
    ['the palette', (user) => user.keyboard('{Meta>}k{/Meta}transactions: delete{Enter}')],
    [
      'a change',
      async (user) => {
        await user.keyboard(`${prefix}e`)
        await user.keyboard('fo{Enter}{Enter}')
      },
    ],
    [
      'prefix d on one of them',
      async (user) => {
        await user.keyboard('{Escape}')
        await user.keyboard(`${prefix}d`)
      },
    ],
  ])('is not run over by %s, and its undo stays', async (_name, again) => {
    const first = held<object>()
    stored.deleteMany.mockReturnValueOnce(first.promise)
    const refused = new IntegrityError('The transaction no longer exists.')
    stored.deleteMany.mockRejectedValue(refused)
    stored.changeMany.mockRejectedValue(refused)
    deletion().mockRejectedValue(refused)
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}d`)
    await again(user)
    await first.answer(gone('a', 'b'))
    expect(useUndoStore.getState().message).toMatchObject({
      text: '2 transactions deleted.',
      action: expect.any(Function) as unknown,
    })
    expect(stored.deleteMany).toHaveBeenCalledOnce()
    expect(stored.changeMany).not.toHaveBeenCalled()
    expect(deletion()).not.toHaveBeenCalled()
  })

  it('is not run over by another of the same single transaction', async () => {
    stored.rows = [row('a', '2026-12-18', 'ride a')]
    const first = held<object>()
    deletion().mockReturnValueOnce(first.promise as never)
    deletion().mockRejectedValue(new IntegrityError('The transaction no longer exists.'))
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`${prefix}d${prefix}d`)
    stored.rows = []
    await first.answer({ row: { id: 'a' } })
    expect(deletion()).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().message).toMatchObject({
      text: 'Transaction deleted.',
      action: expect.any(Function) as unknown,
    })
  })

  it('works again after it failed', async () => {
    stored.deleteMany.mockRejectedValueOnce(new IntegrityError('No.'))
    stored.deleteMany.mockImplementation((ids: string[]) => Promise.resolve(gone(...ids)))
    const { user } = await open()
    await user.keyboard(`${prefix}a${prefix}d`)
    expect(messageText()).toBe('No.')
    await user.keyboard(`${prefix}d`)
    expect(messageText()).toBe('2 transactions deleted.')
  })

  it('leaves another list, its selection and its chosen transaction alone', async () => {
    stored.rows = [...stored.rows, row('old', '2026-11-04', 'ride old')]
    const first = held<object>()
    stored.deleteMany.mockReturnValue(first.promise)
    const { user } = await open()
    await user.click(ride('a'))
    await user.keyboard(`x${prefix}d`)
    await user.keyboard('[[')
    expect(listed()).toEqual(['old'])
    await user.keyboard('x')
    await first.answer(gone('a'))
    expect(selected()).toEqual(['old'])
    expect(useList.getState().chosen).toBeUndefined()
  })
})

it('a change that is still running is not run over by a delete', async () => {
  stored.rows = [row('a', '2026-12-18', 'ride a'), row('b', '2026-12-17', 'ride b')]
  const first = held<object>()
  stored.changeMany.mockReset()
  stored.changeMany.mockReturnValue(first.promise)
  const user = await openChange('fo{Enter}{Enter}')
  await user.keyboard(`${prefix}d`)
  await user.click(button('Delete'))
  expect(stored.deleteMany).not.toHaveBeenCalled()
  await first.answer({
    refusals: [],
    changed: [{ after: { row: { id: 'a', transfer_id: null } } }],
  })
  expect(messageText()).toBe('Category changed on 1 transaction.')
})

describe('two categories of the same name in the change form', () => {
  const other = { name: 'Other', parent_id: null, icon: 'car', color: 'blue', archived: 0 }
  beforeEach(() => {
    stored.moreCategories = [
      { ...other, id: 'other-out', kind: 'expense' },
      { ...other, id: 'other-in', kind: 'income' },
    ]
    stored.rows = [row('a', '2026-12-18', 'ride a')]
    stored.changeMany.mockReset()
    stored.changeMany.mockResolvedValue({ refusals: [], changed: [] })
  })

  it('are both offered, and the picked one is given', async () => {
    const user = await openChange('other')
    expect(suggested()).toEqual(['Other (expense)', 'Other (income)'])
    await user.keyboard('{ArrowDown}{Enter}')
    expect(category().value).toBe('Other (income)')
    await user.keyboard('{Enter}')
    expect(lastChange()).toEqual([['a'], { categoryId: 'other-in' }])
  })

  it('are picked with the mouse', async () => {
    const user = await openChange('other')
    await user.click(within(selection()).getByRole('option', { name: 'Other (income)' }))
    await user.click(button('Change 1'))
    expect(lastChange()).toEqual([['a'], { categoryId: 'other-in' }])
  })

  it('are not given by the bare name', async () => {
    const user = await openChange('other{Escape}')
    expect(within(selection()).getByText('Pick the category from the list.')).toBeTruthy()
    expect(button('Change 1')).toHaveProperty('disabled', true)
    await user.keyboard('{Enter}')
    expect(stored.changeMany).not.toHaveBeenCalled()
  })

  it('leave nothing of the picked one when the text is changed', async () => {
    const user = await openChange('other{ArrowDown}{Enter}')
    await user.keyboard('{Backspace}{Escape}')
    expect(button('Change 1')).toHaveProperty('disabled', true)
  })
})
