import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, vi } from 'vitest'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useShortcutListener } from '@/shared/commands/commands'
import type { Named } from '@/shared/names/named'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useTransactionsCommands } from '../commands'
import { useAskBeforeLeaving } from '../hooks/use-ask-before-leaving'
import { readSearch } from '../logic/filter-params'
import type { EarlierLine } from '../logic/proposal'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { useScanQueue } from '../stores/scan-queue'
import { useSelection } from '../stores/selection'
import { TransactionsPage } from './transactions-page'

// A test file imports this first: what is imported before it does not get these mocks.
export interface Row {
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
  /** Of each kind that a page has none of unless its test gives it some. */
  item: [] as Named[],
  shop: [] as Named[],
  person: [] as Named[],
  event: [] as Named[],
  units: [] as object[],
  openReceipt: [] as object[],
  /** Answers with the printed texts of a shop. */
  readPrintedTexts: vi.fn<(shopId: string) => Promise<EarlierLine[]>>(),
  receiptLines: [] as Row[],
  /** Whether a saved receipt has these three. */
  isSameSaved: vi.fn<(asked: { shopId: string; date: string; printedTotal: number }) => boolean>(),
  /** The database has not answered the last query yet. */
  late: false,
  /** The search has had no answer at all. */
  unfound: false,
  /** The fields of the filters of each search that was asked. */
  asked: [] as string[],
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
  readCsvRows: vi.fn(),
  settings: Object.fromEntries<string>([]),
  /** The scanning endpoint has not been read yet. */
  isEndpointLate: false,
  hasNoWallet: false,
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
  readCsvRows: stored.readCsvRows,
  findQuery: (filters: { field: string; value: string }[]) => () => {
    stored.asked.push(filters.map(({ field }) => field).join(' '))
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

vi.mock('@/db/transaction-queries', () => ({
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
}))
vi.mock('@/db/new-names', () => ({ resolveNewNames: vi.fn() }))
vi.mock('@/db/transactions', () => ({
  addTransaction: vi.fn(),
  changeTransaction: vi.fn((id: string, change: Partial<Row>) => {
    stored.rows = stored.rows.map((row) => (row.id === id ? { ...row, ...change } : row))
    changed.tell()
    return Promise.resolve({})
  }),
}))

vi.mock('@/db/transfers', () => ({
  transactionsWithTransferPartsQuery: (ids: string[]) => () =>
    stored.rows.filter(
      ({ id, transferId }) =>
        ids.includes(id) ||
        (transferId &&
          stored.rows.some((part) => part.transferId === transferId && ids.includes(part.id))),
    ),
  addTransfer: vi.fn(),
  changeTransfer: stored.changeTransfer,
}))

// Leaving the page after a change reads the last backup for the offer.
vi.mock('@/db/backup', () => ({ readLastBackup: () => Promise.resolve() }))
vi.mock('@/db/many-transactions', () => ({
  deleteMany: stored.deleteMany,
  restoreMany: stored.restoreMany,
  changeMany: stored.changeMany,
  undoChangeMany: stored.undoChangeMany,
}))

vi.mock('@/db/receipts', () => ({
  openReceiptQuery: () => stored.openReceipt,
  receiptLinesQuery: () => () => stored.receiptLines,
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

vi.mock('@/db/proposals', () => ({
  acceptProposal: vi.fn(),
  sameReceiptQuery: (asked: Parameters<typeof stored.isSameSaved>[0]) => () =>
    stored.isSameSaved(asked) ? [{ id: 'saved' }] : [],
  readScanLists: vi.fn(),
  readOtherLists: () =>
    Promise.resolve({
      people: stored.person,
      events: stored.event,
      tags: stored.tags,
      wallets: [
        { id: 'cash', currency: 'TMT' },
        { id: 'usd', currency: 'USD' },
      ],
    }),
  printedTextsQuery: (shopId: string) => ({ execute: () => stored.readPrintedTexts(shopId) }),
}))

vi.mock('@/db/settings', () => ({
  settingQuery: (key: string) => {
    const read = () => (stored.settings[key] === undefined ? [] : [{ value: stored.settings[key] }])
    const live = () => (key === 'scanning-endpoint' && stored.isEndpointLate ? undefined : read())
    return Object.assign(live, { execute: () => Promise.resolve(read()) })
  },
  saveSetting: vi.fn((key: string, value: string) => {
    stored.settings = { ...stored.settings, [key]: value }
    changed.tell()
    return Promise.resolve()
  }),
  changeSetting: vi.fn((key: string, change: (old: string | undefined) => string) => {
    stored.settings = { ...stored.settings, [key]: change(stored.settings[key]) }
    changed.tell()
    return Promise.resolve()
  }),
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
      parentId: null,
      icon: 'car',
      color: 'blue',
      archived,
    })),
    ...stored.moreCategories,
  ],
}))

vi.mock('@/db/wallets', () => ({
  walletsQuery: () => [
    {
      id: 'cash',
      name: 'Cash',
      currency: 'TMT',
      balance: 100_000,
      archived: Number(stored.hasNoWallet),
    },
    {
      id: 'usd',
      name: 'Dollars',
      currency: 'USD',
      balance: 0,
      archived: Number(stored.hasNoWallet),
    },
    { id: 'old-card', name: 'Old card', currency: 'TMT', balance: 0, archived: 1 },
  ],
}))

vi.mock('@/db/tags', () => ({ tagsQuery: () => stored.tags, addTag: vi.fn() }))
vi.mock('@/db/items', () => ({ itemsQuery: () => stored.item, addItem: vi.fn() }))
vi.mock('@/db/products', () => ({ productsQuery: none, addProduct: vi.fn() }))
vi.mock('@/db/people', () => ({ peopleQuery: () => stored.person, addPerson: vi.fn() }))
vi.mock('@/db/events', () => ({ eventsQuery: () => stored.event, addEvent: vi.fn() }))
vi.mock('@/db/shops', () => ({ shopsQuery: () => stored.shop, addShop: vi.fn() }))
vi.mock('@/db/units', () => ({ unitsQuery: () => stored.units, addUnit: vi.fn() }))
vi.mock('@/db/rates', () => ({
  ratesQuery: none,
  saveRate: vi.fn(),
}))

vi.mock('@/features/scanning', () => ({
  scanReceipt: vi.fn(),
  showablePhoto: vi.fn((file: Blob) => Promise.resolve(file)),
}))

vi.mock('@/db/debts', () => ({}))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))

export const row = (id: string, date: string, note: string, extra: Partial<Row> = {}): Row => ({
  id,
  date,
  note,
  walletId: 'cash',
  amount: -1000,
  rate: 1,
  rateTyped: 0,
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

export class NoObserver {
  observe() {}
  disconnect() {}
}

export function setUpPage() {
  vi.stubGlobal('IntersectionObserver', NoObserver)
  Element.prototype.scrollIntoView = vi.fn()
  stored.late = false
  stored.settings = {}
  stored.isEndpointLate = false
  stored.hasNoWallet = false
  stored.unfound = false
  stored.asked = []
  stored.unread = false
  stored.read = undefined
  stored.changeTransfer.mockReset()
  stored.changeTransfer.mockResolvedValue({ out: {}, into: {} })
  stored.deleteMany.mockReset()
  stored.readCsvRows.mockReset()
  stored.readCsvRows.mockResolvedValue([])
  stored.readPrintedTexts.mockReset()
  stored.readPrintedTexts.mockResolvedValue([])
  stored.isSameSaved.mockReset()
  stored.isSameSaved.mockReturnValue(false)
  stored.moreCategories = []
  stored.item = []
  stored.shop = []
  stored.person = []
  stored.event = []
  stored.units = []
  stored.openReceipt = []
  stored.receiptLines = []
  stored.tags = [{ id: 'home-ag', name: 'home-ag' }]
  stored.rows = [
    row('now', '2026-12-17', 'this month'),
    row('airport', '2026-10-05', 'Airport', { tagIds: '["home-ag"]' }),
    row('station', '2026-03-04', 'Station'),
    row('gym', '2025-01-02', 'Airport gym', { categoryId: 'old-gym', walletId: 'old-card' }),
  ]
  useList.setState({
    month: undefined,
    chosen: undefined,
    chosenHasLeft: false,
    focusedRow: undefined,
    receiptRow: undefined,
    unfolded: {},
    paneOpen: false,
    searchFormOpen: false,
  })
  useDetails.setState({ field: 'item', editing: undefined, focus: false })
  useSearchLine.setState({
    draft: '',
    pending: undefined,
    applied: [],
    started: false,
    focus: false,
    toList: false,
  })
  useSelection.setState({
    ids: [],
    awaited: [],
    selecting: false,
    lastStop: undefined,
    allAsked: false,
    changeAsked: false,
  })
  useUndoStore.setState({ message: undefined })
  usePaneStore.setState({
    active: undefined,
    activeNumber: undefined,
    activeName: undefined,
    pending: undefined,
  })
}

export function tearDownPage() {
  cleanup()
  vi.unstubAllGlobals()
}

export async function open(path = '/') {
  const Root = () => {
    useTransactionsCommands()
    useAskBeforeLeaving()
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
      createRoute({ getParentRoute: () => root, path: '/prices', component: () => 'Prices' }),
      createRoute({ getParentRoute: () => root, path: '/wallets', component: () => 'Wallets' }),
      createRoute({ getParentRoute: () => root, path: '/settings', component: () => 'Settings' }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())
  return { user: userEvent.setup(), router }
}

export const prefix = '{Control>}b{/Control}'

export const line = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Search' })

export const hasFocus = (element: Element) => element.matches(':focus')

export const chips = () => screen.queryAllByRole('button', { name: /^Remove / })

export const chipTexts = () => chips().map(({ textContent }) => textContent)

export const list = () => screen.getByRole('region', { name: 'Transactions' })

export const transactionId = /^transaction-(.+)$/

export const listed = () =>
  within(list())
    .queryAllByRole('button')
    .flatMap(({ id }) => transactionId.exec(id)?.[1] ?? [])

/** The transaction whose row has the keyboard. */
export const focused = () =>
  within(list())
    .getAllByRole('button')
    .find((button) => hasFocus(button))?.id

/** With the filters that are there already, after the prefix. */
export const comeBack = (user: ReturnType<typeof userEvent.setup>, typed: string) =>
  user.keyboard(`${prefix}/${typed}`)

/** Puts the keyboard in the line and types. */
export async function search(typed: string, path?: string) {
  const { user, router } = await open(path)
  await user.keyboard(`${prefix}/${typed}`)
  return { user, router }
}

const transferPart = (id: string, extra: Partial<Row>) =>
  row(id, '2026-11-02', '', { transferId: 't1', ...extra })

/** 100 dollars exchanged for 1950 manat, with a fee of one dollar. The row entered last is first, as in the list. */
export const exchange = () => [
  transferPart('fee', { walletId: 'usd', categoryId: 'commission', amount: -100, rate: 19.5 }),
  transferPart('into', {
    categoryId: 'transfer',
    amount: 195_000,
    otherId: 'out',
    otherWalletId: 'usd',
    otherAmount: -10_000,
  }),
  transferPart('out', {
    walletId: 'usd',
    categoryId: 'transfer',
    amount: -10_000,
    rate: 19.5,
    otherId: 'into',
    otherWalletId: 'cash',
    otherAmount: 195_000,
  }),
]

export const receiptLine = (id: string, position: number, note: string) =>
  row(id, '2026-11-02', note, { receiptId: 'r1', position })

export const receipt = () => within(list()).getByRole('button', { name: /lines?/ })

export const change = (id: string, changes: Partial<Row>) =>
  act(() => {
    stored.rows = stored.rows.map((one) => (one.id === id ? { ...one, ...changes } : one))
    changed.tell()
  })

export const form = () => screen.queryByRole('region', { name: 'Advanced search' })

export const field = (name: string) =>
  within(form()!).getByRole<HTMLInputElement>('textbox', { name })

/** In the suggestions of the field with the keyboard. */
export const offered = () =>
  within(form()!)
    .queryAllByRole('option')
    .map(({ textContent }) => textContent)

/** The form, with the keyboard in one of its fields. */
export async function openForm(name = 'Text', path?: string) {
  const { user, router } = await open(path)
  await user.keyboard(`${prefix}\\`)
  await waitFor(() => expect(form()).toBeTruthy())
  if (name !== 'Text') {
    act(() => field(name).focus())
  }
  return { user, router }
}

export const shownDetails = () => screen.queryByRole('region', { name: 'Transaction' })

/** The ids of the rows whose checkbox is checked, or nothing while no row has one. */
export const selected = () => {
  const boxes = within(list()).queryAllByRole<HTMLInputElement>('checkbox')
  return boxes.length === 0
    ? undefined
    : boxes.flatMap((box) =>
        box.checked ? (box.getAttribute('aria-labelledby') ?? '').replace('transaction-', '') : [],
      )
}

export const selection = () => screen.getByRole('region', { name: 'Selection' })

export const summary = () => ({
  count: within(selection()).getByRole('heading').textContent,
  sum: within(selection()).getByLabelText('Sum').textContent,
})

export const button = (name: string) => within(selection()).getByRole('button', { name })

export const rightPane = () =>
  ['Selection', 'Transaction', 'Add'].filter((name) =>
    // The add pane is only hidden, by a class.
    screen.queryByRole('region', { name })?.matches(':not(.hidden), .lg\\:block'),
  )

export const ride = (id: string) => screen.getByRole('button', { name: new RegExp(`ride ${id}`) })

export const category = () =>
  within(selection()).getByRole<HTMLInputElement>('textbox', { name: 'Category' })

export const messageText = () => useUndoStore.getState().message?.text

export type User = ReturnType<typeof userEvent.setup>

/** As if the open proposal had been on the screen for a while, since Accept waits for that. */
export const letProposalBeSeen = () =>
  act(() =>
    useScanQueue.setState(({ queue }) => ({
      queue: queue.map((scan) => (scan.state === 'open' ? { ...scan, shownAt: -Infinity } : scan)),
    })),
  )

/** An answer of the database that the test gives when it wants. */
export function held<T>() {
  const { promise, resolve } = Promise.withResolvers<T>()
  return { promise, answer: (value: T) => act(async () => resolve(await Promise.resolve(value))) }
}

// Vitest refuses to export a hoisted constant where it is made.
export { changed, stored }
