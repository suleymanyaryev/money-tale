import type { MoneyDirection } from '@/shared/money/direction'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { CommandPalette } from '@/shared/commands/command-palette'
import { useShortcutListener } from '@/shared/commands/commands'
import { usePaneCommands } from '@/shared/panes/pane-commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { setTabProfile } from '@/shared/profile/tab-profile'
import { UndoMessage } from '@/shared/undo/undo-message'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { asPhone } from '@/shared/ui/test-phone'
import { offered, pick, shownIn } from '@/shared/ui/test-pick'
import { useTransactionsCommands } from '../commands'
import type { WithNewNames } from '@/db/new-names'
import type { Named } from '@/shared/names/named'
import type { spreadDiscount } from '../logic/discount-spread'
import type { TransferLine } from '../logic/read-transfer'
import type { TransferFieldChange } from '../logic/transfer-details'
import type { OpenReceipt } from '../logic/slip'
import { useEntered } from '../stores/entered'
import { forgetEntered } from '../utils/entered-actions'
import { useDetails } from '../stores/details'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { useNextFocus } from '../stores/next-focus'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { continueReceipt } from '../utils/receipt-actions'
import { TransactionsPage } from './transactions-page'

const queries = vi.hoisted(() => ({
  wallets: {},
  categories: {},
  listedRates: {},
  items: {},
  products: {},
  people: {},
  tags: {},
  events: {},
  shops: {},
  units: {},
  lastCategories: {},
  lastProductCategories: {},
  lastUnits: {},
  openReceipt: {},
}))
const stored = vi.hoisted(() => ({
  wallets: [] as unknown[],
  categories: [] as unknown[],
  listedRates: [] as unknown[],
  items: [] as unknown[],
  products: [] as unknown[],
  people: [] as unknown[],
  tags: [] as unknown[],
  events: [] as unknown[],
  shops: [] as unknown[],
  units: [] as unknown[],
  lastCategories: [] as unknown[],
  lastProductCategories: [] as unknown[],
  lastUnits: [] as unknown[],
  purchases: [] as { itemId: string; [column: string]: unknown }[],
  /** Every transaction. The month and by-id queries pick from it, as the database would. */
  rows: [] as
    { id: string; date: string; walletId: string; amount: number; rate: number }[] | undefined,
  settings: Object.fromEntries<string>([]),
  openReceipt: undefined as OpenReceipt | undefined,
  /** The stored receipts, by id. */
  receipts: Object.fromEntries<OpenReceipt>([]),
  /**
   * The live queries of the add pane and of the receipts that have not been answered. With
   * `receipt before`, the lines still are those of the query before.
   */
  unread: new Set<'entered' | 'lines' | 'receipts' | 'receipt before'>(),
}))
// A live query rerenders its component when the stored rows change, which the mock imitates.
const live = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = { version: 0 }
  return {
    state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    changed: () => {
      state.version++
      for (const listener of listeners) {
        listener()
      }
    },
  }
})
interface RowQuery {
  receiptId?: string
  receiptIds?: string[]
  linesOf?: string[]
  month?: string
  walletId?: string
  ids?: string[]
  partIds?: string[]
  purchasesOf?: string
}
vi.mock('@/db/proposals', () => ({ printedTextsQuery: vi.fn() }))
vi.mock('@/db/find', () => ({ findQuery: vi.fn() }))
vi.mock('@/features/scanning', () => ({}))
vi.mock('@/db/use-live-query', async () => {
  const { useSyncExternalStore } = await import('react')
  const isUnread = ({ partIds, receiptId, receiptIds, linesOf }: RowQuery) =>
    (stored.unread.has('entered') && Boolean(partIds?.length)) ||
    (stored.unread.has('lines') && Boolean(receiptId)) ||
    (stored.unread.has('receipts') && Boolean(receiptIds ?? linesOf))
  const useLiveQuery = (query: object | undefined) => {
    // The compiler would keep the answer of a query after the stored rows change.
    'use no memo'
    useSyncExternalStore(live.subscribe, () => live.state.version)
    if (!query) {
      return
    }
    if (query instanceof Object && 'setting' in query) {
      const value = stored.settings[query.setting as string]
      return value === undefined ? [] : [{ value }]
    }
    const name = Object.keys(queries).find((key) => queries[key as keyof typeof queries] === query)
    if (name === 'openReceipt') {
      const open = stored.openReceipt
      // A live query returns the ids as JSON text.
      return open
        ? [
            {
              ...open,
              personIds: JSON.stringify(open.personIds),
              tagIds: JSON.stringify(open.tagIds),
            },
          ]
        : []
    }
    if (name) {
      return stored[name as Exclude<keyof typeof queries, 'openReceipt'>]
    }
    const { month, walletId, ids, partIds, receiptId, receiptIds, linesOf, purchasesOf } =
      query as RowQuery
    if (purchasesOf !== undefined) {
      return stored.purchases.filter(({ itemId }) => itemId === purchasesOf)
    }
    if (isUnread(query)) {
      return
    }
    if (partIds) {
      const transferOf = (row: object) => 'transferId' in row && row.transferId
      const transfers = stored.rows
        ?.filter(({ id }) => partIds.includes(id))
        .map((row) => transferOf(row))
        .filter(Boolean)
      return stored.rows?.filter(
        (row) => partIds.includes(row.id) || transfers!.includes(transferOf(row)),
      )
    }
    if (receiptIds) {
      return receiptIds.flatMap((id) => stored.receipts[id] ?? [])
    }
    if (linesOf) {
      return stored.rows?.filter(
        (row) => 'receiptId' in row && linesOf.includes(row.receiptId as string),
      )
    }
    return receiptId === undefined
      ? stored.rows?.filter((row) =>
          ids
            ? ids.includes(row.id)
            : row.date.startsWith(month!) && (!walletId || row.walletId === walletId),
        )
      : stored.rows?.filter((row) => 'receiptId' in row && row.receiptId === receiptId)
  }
  return {
    useLiveQuery,
    useLiveAnswer: (query: object | undefined) => ({
      rows: useLiveQuery(query),
      isCurrent: !(query && 'receiptId' in query && stored.unread.has('receipt before')),
    }),
  }
})
const saveSetting = vi.hoisted(() => vi.fn())
const changeSetting = vi.hoisted(() => vi.fn())
vi.mock('@/db/settings', () => ({
  settingQuery: (setting: string) => ({ setting }),
  saveSetting,
  changeSetting,
}))
const addTransaction = vi.hoisted(() => vi.fn())
const changeTransaction = vi.hoisted(() => vi.fn())
vi.mock('@/db/transaction-queries', () => ({
  transactionsOfMonthQuery: (month: string, walletId?: string) => ({ month, walletId }),
  transactionsByIdsQuery: (ids: string[]) => ({ ids }),
  listedByIdsQuery: vi.fn(),
  lastCategoryOfItemsQuery: queries.lastCategories,
  lastCategoryOfProductsQuery: queries.lastProductCategories,
  lastUnitOfItemsQuery: queries.lastUnits,
  purchasesQuery: (purchasesOf: string) => ({ purchasesOf }),
}))
vi.mock('@/db/transactions', () => ({ addTransaction, changeTransaction }))
const addTransfer = vi.hoisted(() => vi.fn())
const changeTransfer = vi.hoisted(() => vi.fn())
const deleteMany = vi.hoisted(() => vi.fn())
const restoreMany = vi.hoisted(() => vi.fn())
vi.mock('@/db/many-transactions', () => ({ deleteMany, restoreMany }))
vi.mock('@/db/transfers', () => ({
  transactionsWithTransferPartsQuery: (partIds: string[]) => ({ partIds }),
  addTransfer,
  changeTransfer,
}))
const receipts = vi.hoisted(() => ({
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
vi.mock('@/db/receipts', () => ({
  openReceiptQuery: queries.openReceipt,
  receiptLinesQuery: (receiptId: string) => ({ receiptId }),
  receiptsByIdsQuery: (receiptIds: string[]) => ({ receiptIds }),
  linesOfReceiptsQuery: (linesOf: string[]) => ({ linesOf }),
  ...receipts,
}))
const addItem = vi.hoisted(() => vi.fn())
vi.mock('@/db/items', () => ({ itemsQuery: queries.items, addItem }))
const addProduct = vi.hoisted(() => vi.fn())
vi.mock('@/db/products', () => ({ productsQuery: queries.products, addProduct }))
const addPerson = vi.hoisted(() => vi.fn())
vi.mock('@/db/people', () => ({ peopleQuery: queries.people, addPerson }))
const addTag = vi.hoisted(() => vi.fn())
vi.mock('@/db/tags', () => ({ tagsQuery: queries.tags, addTag }))
const addEvent = vi.hoisted(() => vi.fn())
vi.mock('@/db/events', () => ({ eventsQuery: queries.events, addEvent }))
const addShop = vi.hoisted(() => vi.fn())
vi.mock('@/db/shops', () => ({ shopsQuery: queries.shops, addShop }))
const addUnit = vi.hoisted(() => vi.fn())
vi.mock('@/db/units', () => ({ unitsQuery: queries.units, addUnit }))
vi.mock('@/db/wallets', () => ({ walletsQuery: queries.wallets }))
vi.mock('@/db/new-names', () => ({
  resolveNewNames: (change: WithNewNames) => Promise.resolve(withMadeNames(change)),
}))
// The Wallets page loads with the wallets feature.
vi.mock('@/db/debts', () => ({}))
vi.mock('@/db/categories', () => ({ categoriesQuery: queries.categories }))
const saveRate = vi.hoisted(() => vi.fn())
vi.mock('@/db/rates', () => ({
  saveRate,
  ratesQuery: queries.listedRates,
}))
const readLastBackup = vi.hoisted(() => vi.fn<() => Promise<string | undefined>>())
const takeBackupData = vi.hoisted(() => vi.fn<() => Promise<unknown>>())
const saveLastBackup = vi.hoisted(() => vi.fn<(madeAt: string) => Promise<void>>())
vi.mock('@/db/backup', () => ({
  lastBackupQuery: {},
  readLastBackup,
  takeBackupData,
  saveLastBackup,
}))
const downloadFile = vi.hoisted(() => vi.fn())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
vi.mock('@/features/currencies', () => ({ useMainCurrency: () => ({ code: 'TMT' }) }))
vi.mock('@/shared/date/use-today', () => ({ useToday: () => '2026-12-18' }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
  useNavigate: () => vi.fn(),
  useSearch: () => ({}),
  useRouterState: ({ select }: { select: (state: object) => unknown }) =>
    select({ location: { pathname: '/', search: {} } }),
}))

const wallet = (id: string, name: string, balance: number, extra = {}) => ({
  id,
  name,
  currency: 'TMT',
  balance,
  archived: 0,
  ...extra,
})
const category = (id: string, name: string, extra = {}) => ({
  id,
  name,
  kind: 'expense',
  parentId: null,
  icon: 'car',
  color: 'blue',
  archived: 0,
  ...extra,
})

/** What addTransaction would store and the live queries would then show. */
function saved(
  id: string,
  input: {
    amount: number
    direction?: MoneyDirection
    categoryId: string | null
    itemId?: string | null
    productId?: string | null
    personIds?: string[]
    tagIds?: string[]
    eventId?: string | null
    shopId?: string | null
    priceBeforeDiscount?: number | null
    originalAmount?: number | null
    originalCurrency?: string | null
    refund?: boolean
    rate?: number | null
    quantity?: number | null
    unitId?: string | null
    sizeQuantity?: number | null
    sizeUnitId?: string | null
    periodStart?: string | null
    periodEnd?: string | null
    date: string
    walletId: string
  },
) {
  const isIn = input.categoryId === 'salary' || input.refund || input.direction === 'in'
  const sign = isIn ? 1 : -1
  return {
    id,
    date: input.date,
    walletId: input.walletId,
    amount: sign * input.amount,
    rate: input.rate ?? 1,
    rateTyped: input.rate ? 1 : 0,
    categoryId: input.categoryId,
    itemId: input.itemId ?? null,
    productId: input.productId ?? null,
    // A live query returns the ids as JSON text.
    personIds: JSON.stringify(input.personIds ?? []),
    tagIds: JSON.stringify(input.tagIds ?? []),
    eventId: input.eventId ?? null,
    shopId: input.shopId ?? null,
    note: '',
    toFinish: input.categoryId ? 0 : 1,
    priceBeforeDiscount: input.priceBeforeDiscount ? sign * input.priceBeforeDiscount : null,
    refund: input.refund ? 1 : 0,
    quantity: input.quantity ?? null,
    unitId: input.unitId ?? null,
    sizeQuantity: input.sizeQuantity ?? null,
    sizeUnitId: input.sizeUnitId ?? null,
    periodStart: input.periodStart ?? null,
    periodEnd: input.periodEnd ?? null,
    originalAmount: input.originalAmount ? sign * input.originalAmount : null,
    originalCurrency: input.originalCurrency ?? null,
    createdAt: id,
  }
}

const isHalf = (row: object) => 'categoryId' in row && row.categoryId === 'transfer'

const transferOf = (row: object) =>
  'transferId' in row ? (row.transferId as string | null) : undefined

/** Returns what closing does: the id of what was open, or its header before the first line. */
const listOfNewName = {
  item: 'items',
  person: 'people',
  tag: 'tags',
  event: 'events',
  shop: 'shops',
} as const

/** Stands in for the database, which makes the new names of a write inside it. */
function withMadeNames<T extends object>(change: T): T {
  const { newNames, ...rest } = change as T & WithNewNames
  if (!newNames) {
    return change
  }
  let written = JSON.stringify(rest)
  for (const { list, name, id } of newNames) {
    const key = listOfNewName[list]
    const made = `new-${name}`
    const known = stored[key] as Named[]
    if (known.every((one) => one.id !== made)) {
      Object.assign(stored, { [key]: [...known, { id: made, name }] })
      live.changed()
    }
    written = written.replaceAll(`"${id}"`, () => `"${made}"`)
  }
  return JSON.parse(written) as T
}

const newName = (list: keyof typeof listOfNewName, name: string) => ({
  list,
  name,
  id: `new:${list}:${name.toLowerCase()}`,
})

function leaveOpenReceipt() {
  const open = stored.openReceipt
  stored.openReceipt = undefined
  if (!open?.id) {
    return open
  }
  stored.receipts[open.id] = open
  return { id: open.id }
}

/** A receipt goes with its last line. The open one stays open as a header. */
function dropEmptyReceipt() {
  const open = stored.openReceipt
  if (open?.id && stored.rows!.every((row) => !('receiptId' in row && row.receiptId === open.id))) {
    stored.openReceipt = { ...open, id: null }
  }
}

const removedReceipt = (was: OpenReceipt | undefined) =>
  was?.id && !stored.openReceipt?.id ? { row: { id: was.id }, wasOpen: true } : undefined

beforeEach(() => {
  // The day of useToday above. The calendar and the offer of a backup read the clock themselves.
  vi.setSystemTime(new Date('2026-12-18T12:00:00Z'))
  stored.unread.clear()
  stored.wallets = [wallet('cash', 'Cash', 100_000), wallet('card', 'Card', 5000)]
  stored.categories = [category('taxi', 'Taxi'), category('salary', 'Salary', { kind: 'income' })]
  stored.listedRates = []
  stored.items = [
    { id: 'potato', name: 'Potato', parentId: null },
    { id: 'bread', name: 'Bread', parentId: null },
  ]
  stored.people = [
    { id: 'wife', name: 'Wife' },
    { id: 'my-son', name: 'My son' },
  ]
  stored.tags = [
    { id: 'home-ag', name: 'home-ag' },
    { id: 'gift', name: 'gift' },
    { id: 'my-tag', name: 'My tag' },
  ]
  stored.events = [
    { id: 'ramadan', name: 'Ramadan 2026', startDate: '2026-02-18', endDate: null },
    { id: 'renovation', name: 'Renovation', startDate: null, endDate: null },
  ]
  stored.shops = [
    { id: 'ak-gaya', name: 'Ak gaya' },
    { id: 'bereket', name: 'Bereket bazaar' },
  ]
  stored.units = [
    { id: 'kg', name: 'kg' },
    { id: 'unit-pack', name: 'pack' },
  ]
  stored.lastCategories = [{ itemId: 'potato', categoryId: 'taxi' }]
  stored.lastUnits = [{ itemId: 'potato', unitId: 'kg' }]
  stored.products = []
  stored.lastProductCategories = []
  stored.purchases = []
  stored.rows = []
  addItem.mockReset().mockImplementation((name: string) => {
    stored.items = [...stored.items, { id: `new-${name}`, name, parentId: null }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  addProduct.mockReset().mockImplementation((draft: { name: string; itemId: string }) => {
    const row = { id: `new-${draft.name}`, unitId: null, sizeQuantity: null, sizeUnitId: null }
    stored.products = [...stored.products, { ...row, ...draft }]
    live.changed()
    return Promise.resolve(row)
  })
  addPerson.mockReset().mockImplementation((name: string) => {
    stored.people = [...stored.people, { id: `new-${name}`, name }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  addEvent.mockReset().mockImplementation((name: string) => {
    stored.events = [...stored.events, { id: `new-${name}`, name, startDate: null, endDate: null }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  addShop.mockReset().mockImplementation((name: string) => {
    stored.shops = [...stored.shops, { id: `new-${name}`, name }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  addUnit.mockReset().mockImplementation((name: string) => {
    stored.units = [...stored.units, { id: `new-${name}`, name }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  addTag.mockReset().mockImplementation((name: string) => {
    stored.tags = [...stored.tags, { id: `new-${name}`, name }]
    live.changed()
    return Promise.resolve({ id: `new-${name}`, name })
  })
  let count = 0
  addTransaction.mockReset().mockImplementation((draft: Parameters<typeof saved>[1]) => {
    const row = saved(`t${++count}`, draft)
    stored.rows = [...stored.rows!, row]
    live.changed()
    return Promise.resolve({ id: row.id })
  })
  addTransfer.mockReset().mockImplementation((draft: TransferLine) => {
    const { date, fromWalletId, toWalletId, amountOut, amountIn, fee, tagIds, note } = draft
    const arrived = amountIn ?? amountOut
    const half = (
      [walletId, amount]: [string, number],
      [otherWalletId, otherAmount]: [string, number],
    ) => ({
      ...saved('', {
        amount: Math.abs(amount),
        categoryId: 'transfer',
        tagIds,
        date,
        walletId,
      }),
      amount,
      note,
      transferId: 'transfer-1',
      otherWalletId,
      otherAmount,
    })
    const [left, came]: [string, number][] = [
      [fromWalletId, 0 - amountOut],
      [toWalletId, arrived],
    ]
    const outId = `t${++count}`
    const intoId = `t${++count}`
    const out = { ...half(left!, came!), id: outId, otherId: intoId }
    const into = { ...half(came!, left!), id: intoId, otherId: outId }
    const ofFee = { categoryId: 'commission', date, walletId: fromWalletId }
    const fees = fee
      ? [{ ...saved(`t${++count}`, { ...ofFee, amount: fee }), transferId: 'transfer-1' }]
      : []
    stored.rows = [...stored.rows!, out, into, ...fees]
    live.changed()
    return Promise.resolve({ out: { id: out.id }, into: { id: into.id }, fee: fees[0] })
  })
  stored.openReceipt = undefined
  stored.receipts = {}
  receipts.startReceipt.mockReset().mockImplementation((header: OpenReceipt) => {
    stored.openReceipt = { ...header, id: null }
    live.changed()
    return Promise.resolve()
  })
  receipts.closeReceipt.mockReset().mockImplementation(() => {
    const left = leaveOpenReceipt()
    live.changed()
    return Promise.resolve(left)
  })
  receipts.continueReceipt.mockReset().mockImplementation((id: string) => {
    const left = leaveOpenReceipt()
    stored.openReceipt = stored.receipts[id]
    live.changed()
    return Promise.resolve(left)
  })
  receipts.changeReceiptHeader.mockReset().mockImplementation((changes: Partial<OpenReceipt>) => {
    stored.openReceipt = { ...stored.openReceipt!, ...withMadeNames(changes) }
    live.changed()
    return Promise.resolve()
  })
  receipts.stepReceiptDate
    .mockReset()
    .mockImplementation(async (step: (date: string) => string) => {
      await receipts.changeReceiptHeader({ date: step(stored.openReceipt!.date) })
    })
  receipts.addReceiptLine.mockReset().mockImplementation((draft: Parameters<typeof saved>[1]) => {
    const { date, shopId, id } = stored.openReceipt!
    const receiptId = id ?? `r${++count}`
    const row = {
      ...saved(`t${++count}`, { ...draft, date, shopId }),
      receiptId,
      position: count,
    }
    stored.openReceipt = { ...stored.openReceipt!, id: receiptId }
    stored.rows = [...stored.rows!, row]
    live.changed()
    return Promise.resolve({ id: row.id })
  })
  interface Prices {
    id: string
    amount: number
    priceBeforeDiscount: number | null
  }
  const store = (lines: Prices[]) => {
    stored.rows = stored.rows!.map((row) => ({ ...row, ...lines.find(({ id }) => id === row.id) }))
    live.changed()
  }
  receipts.discountReceipt
    .mockReset()
    .mockImplementation(
      async (spread: (lines: Parameters<typeof spreadDiscount>[0]) => Prices[]) => {
        const lines = stored
          .rows!.filter((row) => 'receiptId' in row && row.receiptId === stored.openReceipt!.id)
          .map((row) => ({
            id: row.id,
            amount: row.amount,
            priceBeforeDiscount: (row as unknown as Prices).priceBeforeDiscount,
            refund: (row as unknown as { refund: number }).refund,
            currency: 'TMT',
            headerCurrency: 'TMT',
          }))
        const after = await Promise.resolve(lines).then(spread)
        store(after)
        return { before: lines.filter((line) => after.some(({ id }) => id === line.id)), after }
      },
    )
  receipts.undoDiscount.mockReset().mockImplementation(({ before }: { before: Prices[] }) => {
    store(before)
    return Promise.resolve()
  })
  changeTransaction.mockReset().mockImplementation((id: string, given: Record<string, unknown>) => {
    const change = withMadeNames(given)
    stored.rows = stored.rows!.map((row) => {
      if (row.id !== id) {
        return row
      }
      // The sign is the database's work and is tested there. Here it only has to be plausible.
      const {
        categoryId,
        refund: wasRefund,
        direction,
      } = { ...row, ...change } as {
        categoryId?: string
        refund?: number | boolean
        direction?: MoneyDirection
      }
      const isCorrection = (row as { categoryId?: string }).categoryId === 'correction'
      const refund = isCorrection ? row.amount > 0 && categoryId === 'taxi' : wasRefund
      const signOfCategory = categoryId === 'salary' || refund ? 1 : -1
      const keptSign =
        isCorrection || categoryId === 'debt' ? Math.sign(row.amount) : signOfCategory
      const sign = direction ? { in: 1, out: -1 }[direction] : keptSign
      const amount =
        sign * (typeof change.amount === 'number' ? change.amount : Math.abs(row.amount))
      const toFinish = typeof change.toFinish === 'boolean' && {
        toFinish: Number(change.toFinish),
      }
      // The live query returns the link ids as JSON text.
      const { personIds, tagIds } = change as { personIds?: string[]; tagIds?: string[] }
      const links = {
        ...(personIds && { personIds: JSON.stringify(personIds) }),
        ...(tagIds && { tagIds: JSON.stringify(tagIds) }),
      }
      const original = typeof change.originalAmount === 'number' && {
        originalAmount: sign * change.originalAmount,
      }
      const beforeDiscount = typeof change.priceBeforeDiscount === 'number' && {
        priceBeforeDiscount: sign * change.priceBeforeDiscount,
      }
      const rate = change.rate === undefined ? row.rate : ((change.rate as number | null) ?? 1)
      return {
        ...row,
        ...change,
        amount,
        refund: refund ? 1 : 0,
        ...original,
        ...beforeDiscount,
        rate,
        ...toFinish,
        ...links,
      }
    })
    live.changed()
    return Promise.resolve({})
  })
  // What each of these returns is what its undo puts back.
  const before = () => ({ rows: stored.rows, openReceipt: stored.openReceipt })
  const putBack = (was: ReturnType<typeof before>) => {
    Object.assign(stored, was)
    live.changed()
    return Promise.resolve(Boolean(was.openReceipt?.id))
  }
  changeTransfer
    .mockReset()
    .mockImplementation((transferId: string, given: TransferFieldChange) => {
      const { fromWalletId, toWalletId, amountOut, amountIn, fee, tagIds, note, date } =
        withMadeNames(given)
      const isPart = (row: object) => 'transferId' in row && row.transferId === transferId
      const parts = stored.rows!.filter((row) => isPart(row))
      const out = parts.find((row) => isHalf(row) && row.amount < 0)!
      const into = parts.find((row) => isHalf(row) && row.amount > 0)!
      const currencyOf = (walletId: string) =>
        (stored.wallets as { id: string; currency: string }[]).find(({ id }) => id === walletId)!
          .currency
      const oneAmount =
        currencyOf(out.walletId) === currencyOf(into.walletId) ? (amountOut ?? amountIn) : undefined
      const left = {
        walletId: fromWalletId ?? out.walletId,
        amount: 0 - (oneAmount ?? amountOut ?? -out.amount),
      }
      const came = {
        walletId: toWalletId ?? into.walletId,
        amount: oneAmount ?? amountIn ?? into.amount,
      }
      if (left.walletId === came.walletId) {
        return Promise.reject(new IntegrityError('a transfer is between two different wallets'))
      }
      const shared = { ...(date && { date }), ...(note !== undefined && { note }) }
      const ofHalf = { ...shared, ...(tagIds && { tagIds: JSON.stringify(tagIds) }) }
      const others = (other: typeof left) => ({
        otherWalletId: other.walletId,
        otherAmount: other.amount,
      })
      const oldFee = parts.find((row) => !isHalf(row))
      const feeAmount = fee === undefined ? oldFee && -oldFee.amount : fee
      const halves = [
        { ...out, ...ofHalf, ...left, ...others(came) },
        { ...into, ...ofHalf, ...came, ...others(left) },
      ]
      const changed = [
        ...halves,
        ...(feeAmount
          ? [
              {
                ...saved(oldFee?.id ?? `t${++count}`, {
                  amount: feeAmount,
                  categoryId: 'commission',
                  date: date ?? out.date,
                  walletId: left.walletId,
                }),
                transferId,
              },
            ]
          : []),
      ]
      stored.rows = [...stored.rows!.filter((row) => !isPart(row)), ...changed]
      live.changed()
      return Promise.resolve({ out: halves[0], into: halves[1] })
    })
  deleteMany.mockReset().mockImplementation((ids: string[]) => {
    const was = before()
    const transferIds = new Set(
      stored.rows!.filter((row) => ids.includes(row.id)).flatMap((row) => transferOf(row) ?? []),
    )
    const isPart = (row: object) => transferIds.has(transferOf(row)!)
    const gone = stored.rows!.filter((row) => ids.includes(row.id) || isPart(row))
    stored.rows = stored.rows!.filter((row) => !gone.includes(row))
    dropEmptyReceipt()
    live.changed()
    const parts = gone.filter((row) => isPart(row))
    return Promise.resolve({
      transactions: gone
        .filter((row) => !isPart(row))
        .map((row) => ({
          row: { id: row.id, receipt_id: 'receiptId' in row ? row.receiptId : null },
          receipt: removedReceipt(was.openReceipt),
        })),
      transfers: parts.length > 0 ? [{ rows: parts }] : [],
      was,
    })
  })
  restoreMany
    .mockReset()
    .mockImplementation(async ({ was }: { was: ReturnType<typeof before> }) =>
      (await putBack(was)) ? was.openReceipt!.id : undefined,
    )
  receipts.takeOutOfReceipt.mockReset().mockImplementation((id: string) => {
    const was = before()
    const line = stored.rows!.find((row) => row.id === id) as unknown as { receiptId: string }
    stored.rows = stored.rows!.map((row) =>
      row.id === id ? { ...row, receiptId: null, position: null } : row,
    )
    dropEmptyReceipt()
    live.changed()
    return Promise.resolve({
      place: { receiptId: line.receiptId },
      receipt: removedReceipt(was.openReceipt),
      was,
    })
  })
  receipts.addToReceipt.mockReset().mockImplementation((id: string) => {
    const was = before()
    const receiptId = stored.openReceipt!.id ?? 'r-new'
    const { date, shopId } = stored.openReceipt!
    stored.openReceipt = { ...stored.openReceipt!, id: receiptId }
    stored.rows = stored.rows!.map((row) =>
      row.id === id ? { ...row, receiptId, position: 99, date, shopId } : row,
    )
    live.changed()
    return Promise.resolve({ was })
  })
  for (const undoMove of [receipts.undoTakeOut, receipts.undoAddToReceipt]) {
    undoMove
      .mockReset()
      .mockImplementation(({ was }: { was: ReturnType<typeof before> }) => putBack(was))
  }
  stored.settings = {}
  saveSetting.mockReset().mockImplementation((key: string, value: string) => {
    stored.settings = { ...stored.settings, [key]: value }
    live.changed()
    return Promise.resolve()
  })
  changeSetting
    .mockReset()
    .mockImplementation((key: string, change: (old: string | undefined) => string) => {
      void saveSetting(key, change(stored.settings[key]))
      return Promise.resolve()
    })
  readLastBackup.mockReset().mockResolvedValue(undefined)
  takeBackupData.mockReset().mockResolvedValue({ databaseVersion: 5, tables: {} })
  saveLastBackup.mockReset().mockResolvedValue()
  downloadFile.mockReset()
  forgetEntered()
  useNextFocus.setState({ part: undefined })
  useReceiptSwitch.setState({
    to: undefined,
    header: [],
    enterWaits: false,
    rowWaits: undefined,
    daysWait: 0,
  })
  useGrid.setState({
    selected: undefined,
    editing: undefined,
    rejected: {},
    keeping: undefined,
    folded: [],
  })
  useList.setState({
    month: undefined,
    chosen: undefined,
    receiptRow: undefined,
    unfolded: {},
    paneOpen: false,
  })
  useDetails.setState({ field: 'item', editing: undefined, focus: false })
  useUndoStore.setState({ message: undefined })
})
afterEach(cleanup)
afterEach(() => {
  vi.useRealTimers()
})

const quickLine = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' })
const dateButton = () => screen.getByRole('button', { name: /^Date for all/ })
const calendar = () => screen.queryByRole('dialog', { name: 'Calendar' })

/** The page with what the app shell mounts beside it: the commands, the keys and undo. */
function WithCommands() {
  useTransactionsCommands()
  usePaneCommands()
  useShortcutListener('/')
  return (
    <>
      <TransactionsPage />
      <UndoMessage />
    </>
  )
}

const prefix = (user: ReturnType<typeof userEvent.setup>, key: string) =>
  user.keyboard(`{Control>}b{/Control}${key}`)

describe('opening', () => {
  it('shows nothing until the database has answered', () => {
    stored.rows = undefined
    render(<TransactionsPage />)
    expect(screen.queryByRole('textbox', { name: 'Quick line' })).toBeNull()
  })

  it('has the cursor in the quick line, on today and the first wallet, with nothing entered', () => {
    render(<TransactionsPage />)

    expect(quickLine().matches(':focus')).toBe(true)
    expect(dateButton().textContent).toBe('Fri 18 Dec')
    expect(shownIn(wallets())).toBe('All wallets')
    expect(within(screen.getByRole('region', { name: 'Add' })).queryByRole('combobox')).toBeNull()
    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
    expect(screen.getByText('No transactions this month.')).toBeTruthy()
  })

  it('enters in the first active wallet when the remembered one is archived', async () => {
    const user = userEvent.setup()
    stored.wallets = [wallet('old', 'Old', 0, { archived: 1 }), wallet('card', 'Card', 5000)]
    stored.settings = { 'add-pane-wallet': 'old' }
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ walletId: 'card' }))
  })

  it.each(['old', 'gone'])('shows all wallets when the stored one is %s', (id) => {
    stored.wallets = [wallet('old', 'Old', 0, { archived: 1 }), wallet('card', 'Card', 5000)]
    stored.settings = { 'list-wallet': id }
    render(<TransactionsPage />)

    expect(shownIn(wallets())).toBe('All wallets')
    expect(screen.getByLabelText('Balance shown').textContent).toContain('50.00 TMT')
  })
})

describe('remembering', () => {
  it('opens on the remembered date, wallet shown and unsent text', () => {
    stored.settings = {
      'add-pane-date': '2026-12-03',
      'list-wallet': 'card',
      'quick-line-text': '/taxi 20',
    }
    render(<TransactionsPage />)

    expect(dateButton().textContent).toBe('Thu 3 Dec')
    expect(shownIn(wallets())).toBe('Card')
    expect(quickLine()).toHaveProperty('value', '/taxi 20')
  })

  it('saves the text on every change, and an empty text when it is cleared', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/ta')
    expect(saveSetting).toHaveBeenLastCalledWith('quick-line-text', '/ta')
    await user.keyboard('{Escape}{Escape}')
    expect(saveSetting).toHaveBeenLastCalledWith('quick-line-text', '')
  })

  it('clears the saved text when a line is entered', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')

    expect(stored.settings['quick-line-text']).toBe('')
  })

  it('keeps the unsent text when the line is refused', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi{Enter}')

    expect(stored.settings['quick-line-text']).toBe('/taxi')
  })

  it('saves the date when it is changed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(screen.getByRole('button', { name: 'Next day' }))

    expect(stored.settings['add-pane-date']).toBe('2026-12-19')
  })

  it('keeps the remembered date when today has moved on', () => {
    stored.settings = { 'add-pane-date': '2026-11-02' }
    render(<TransactionsPage />)

    expect(dateButton().textContent).toBe('Mon 2 Nov')
  })
})

const enteredIn = () =>
  addTransaction.mock.calls.map(([input]) => (input as { walletId: string }).walletId)

describe('the wallet of a new transaction or receipt', () => {
  it('is the single wallet last chosen above the list, also with all wallets shown', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<TransactionsPage />)

    await pick(user, wallets(), /Card/)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await pick(user, wallets(), 'All wallets')
    await user.type(quickLine(), '/taxi 30{Enter}')
    expect(enteredIn()).toEqual(['card', 'card'])

    unmount()
    render(<TransactionsPage />)
    expect(shownIn(wallets())).toBe('All wallets')
    await user.type(quickLine(), '/taxi 40{Enter}')
    expect(enteredIn()).toEqual(['card', 'card', 'card'])
  })

  it('is another for the one line that names it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await pick(user, wallets(), /Card/)
    await user.type(quickLine(), '/taxi 20 $cash{Enter}')
    await user.type(quickLine(), '/taxi 30{Enter}')

    expect(enteredIn()).toEqual(['cash', 'card'])
    expect(shownIn(wallets())).toBe('Card')
  })

  it('is that of the open receipt, whatever is chosen above the list', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await pick(user, wallets(), /Card/)
    await prefix(user, 'r')

    await pick(user, wallets(), /Cash/)
    await user.type(quickLine(), '/taxi 20{Enter}')

    expect(stored.openReceipt).toMatchObject({ walletId: 'card' })
    expect(receipts.changeReceiptHeader).not.toHaveBeenCalled()
    expect(receipts.addReceiptLine.mock.calls.flat()).toContainEqual(
      expect.objectContaining({ walletId: 'card' }),
    )
  })
})

describe('entering a line', () => {
  it('saves it with the date and wallet of the pane, clears the line and shows it in just entered and the day card', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20+15+20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith({
      kind: 'transaction',
      date: '2026-12-18',
      walletId: 'cash',
      amount: 5500,
      categoryId: 'taxi',
      itemId: null,
      productId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: '',
      toFinish: false,
      priceBeforeDiscount: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
    })
    expect(quickLine()).toHaveProperty('value', '')
    const entered = screen.getByRole('grid', { name: 'Just entered' })
    expect(within(entered).getByText('Taxi')).toBeTruthy()
    expect(within(entered).getByText('−55.00 TMT')).toBeTruthy()
    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('Taxi')).toBeTruthy()
    const row = within(card).getByRole('listitem')
    expect(within(row).getByText('−55.00 TMT').className).toContain('text-danger')
    // The day's total is the same, as it is the only line.
    expect(within(card).getAllByText('−55.00 TMT')).toHaveLength(2)
    expect(screen.getByText('1 entered · 55.00 TMT out')).toBeTruthy()
  })

  it('shows an income line as money in', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/salary 9000{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('+9,000.00 TMT').className).toContain('text-good')
  })

  it('marks a line with no category to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('No category')).toBeTruthy()
    expect(within(card).getByText('to finish')).toBeTruthy()
  })

  it('counts what was just entered and its money out', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '/salary 100{Enter}')
    await user.type(quickLine(), '/taxi 5{Enter}')

    expect(screen.getByText('3 entered · 25.00 TMT out')).toBeTruthy()
  })

  it('counts what is in another currency after the money out, which leaves it out', async () => {
    stored.wallets = [
      wallet('cash', 'Cash', 100_000),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
    ]
    stored.listedRates = [{ currency: 'USD', rate: 19.5, startDate: '2026-12-01' }]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 40{Enter}')
    await user.type(quickLine(), '/taxi 60{Enter}')
    await user.type(quickLine(), '/taxi 5 $dollars{Enter}')

    expect(screen.getByText('3 entered · 100.00 TMT out · 1 in another currency')).toBeTruthy()
  })

  it('saves on the date the pane was set to', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(screen.getByRole('button', { name: 'Previous day' }))
    await user.type(quickLine(), '20{Enter}')

    expect(dateButton().textContent).toBe('Thu 17 Dec')
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-17' }))
  })

  it('refuses a line it cannot read and says why, saving nothing', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi{Enter}')
    expect(screen.getByRole('status').textContent).toContain('Nothing saved. Add an amount')

    await user.type(quickLine(), ' /groceries 20{Enter}')
    expect(screen.getByRole('status').textContent).toBe('/groceries: no category · Nothing saved')
    expect(addTransaction).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '/taxi /groceries 20')
  })

  it('keeps the line and shows the reason when saving is refused', async () => {
    addTransaction.mockRejectedValue(new IntegrityError('No USD rate on 18 Dec'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(screen.getByRole('status').textContent).toContain('Nothing saved: No USD rate on 18 Dec')
    expect(quickLine()).toHaveProperty('value', '20')
  })

  it('selects the first piece it cannot read on Enter, so that typing replaces it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 /nosuch !no{Enter}')

    expect([quickLine().selectionStart, quickLine().selectionEnd]).toEqual([3, 10])
    await user.keyboard('/taxi')
    expect(quickLine()).toHaveProperty('value', '20 /taxi !no')
  })

  it('puts the cursor at the end of a refused line that has no piece to select', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi{ArrowLeft}{ArrowLeft}{Enter}')

    expect([quickLine().selectionStart, quickLine().selectionEnd]).toEqual([5, 5])
  })

  it('clears the line on Esc', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Escape}')

    expect(quickLine()).toHaveProperty('value', '')
  })
})

const entry = (id: string, date: string, walletId: string, amount: number, extra = {}) => ({
  id,
  date,
  walletId,
  amount,
  rate: 1,
  rateTyped: 0,
  categoryId: null,
  productId: null,
  personIds: '[]',
  tagIds: '[]',
  eventId: null,
  shopId: null,
  note: '',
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
  ...extra,
})
const wallets = () => screen.getByRole('combobox', { name: 'Wallet shown' })
const day = (name: string) => screen.getByRole('region', { name })
const rowOf = (name: string, text: RegExp) => within(day(name)).getByRole('button', { name: text })
const chosen = () =>
  screen
    .getAllByRole('button', { pressed: true })
    .map((button) => button.id)
    .filter((id) => id.startsWith('transaction-'))
const scrollIntoView = vi.fn()

describe('the list', () => {
  beforeEach(() => {
    stored.wallets = [
      wallet('cash', 'Cash', 100_000),
      wallet('card', 'Card', 5000),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
      wallet('old', 'Old', 700, { archived: 1 }),
    ]
    stored.listedRates = [{ currency: 'USD', rate: 19.5, startDate: '2026-12-01' }]
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
      entry('c', '2026-12-17', 'usd', -1000, { rate: 19.5, note: 'lunch', toFinish: 1 }),
      entry('d', '2026-11-30', 'cash', -500, { categoryId: 'taxi' }),
    ]
    scrollIntoView.mockClear()
    Element.prototype.scrollIntoView = scrollIntoView
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('offers all wallets and each active wallet with its balance, and shows the name of the chosen one', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    expect(await offered(user, wallets())).toEqual([
      'All wallets',
      'Cash 1,000.00 TMT',
      'Card 50.00 TMT',
      'Dollars 100.00 USD',
    ])
    await pick(user, wallets(), /Cash/)
    expect(shownIn(wallets())).toBe('Cash')
  })

  it('offers only the names on a phone', async () => {
    asPhone()
    const user = userEvent.setup()
    render(<TransactionsPage />)

    const options = within(wallets()).getAllByRole('option')
    expect(options.map(({ textContent }) => textContent)).toEqual([
      'All wallets',
      'Cash',
      'Card',
      'Dollars',
    ])
    await user.selectOptions(wallets(), 'Card')
    expect(screen.getByLabelText('Balance shown').textContent).toBe('50.00 TMT')
  })

  it('shows the balance of all wallets in the main currency at today’s rates', () => {
    render(<TransactionsPage />)

    // 1,000.00 + 50.00 + 100.00 USD at 19.50
    expect(screen.getByLabelText('Balance shown').textContent).toContain('3,000.00 TMT')
    expect(screen.queryByText(/no rate/)).toBeNull()
  })

  it('says which currencies have no rate', () => {
    stored.listedRates = []
    render(<TransactionsPage />)

    expect(screen.getByLabelText('Balance shown').textContent).toContain('1,050.00 TMT')
    expect(screen.getByText(/USD not included, no rate/)).toBeTruthy()
  })

  it('shows one wallet’s balance in its currency and lists only its transactions', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await pick(user, wallets(), /Dollars/)

    expect(screen.getByLabelText('Balance shown').textContent).toContain('100.00 USD')
    expect(screen.queryByText(/no rate/)).toBeNull()
    expect(day('Yesterday 17 December 2026')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Today 18 December 2026' })).toBeNull()
  })

  it('writes the day, its weekday and its total in the currency of the card above', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    // Each row at its stored rate: -20.00 + 9,000.00
    expect(within(day('Today 18 December 2026')).getAllByText('8,980.00 TMT')).toHaveLength(1)
    expect(within(day('Yesterday 17 December 2026')).getAllByText('−195.00 TMT')).toHaveLength(1)

    await pick(user, wallets(), /Dollars/)
    expect(within(day('Yesterday 17 December 2026')).getAllByText('−10.00 USD')).toHaveLength(2)
  })

  it('shows the month before last, last month and this month, and steps with the keys beyond them', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    const tab = (name: string) => screen.getByRole('button', { name })

    expect(tab('This month').getAttribute('aria-pressed')).toBe('true')
    expect(tab('October')).toBeTruthy()

    await user.click(tab('Last month'))
    expect(day('Monday 30 November 2026')).toBeTruthy()

    await user.keyboard(']')
    expect(tab('This month').getAttribute('aria-pressed')).toBe('true')
    await user.keyboard(']')
    expect(screen.getByText('No transactions this month.')).toBeTruthy()
    expect(tab('This month').getAttribute('aria-pressed')).toBe('false')
    await user.keyboard('[[')
    await user.keyboard('[[')
    expect(tab('Last month').getAttribute('aria-pressed')).toBe('true')
    await user.keyboard('[[')
    expect(tab('October').getAttribute('aria-pressed')).toBe('true')
  })

  it('shows the month’s inflow, outflow and net, in the main currency at each stored rate for all wallets', () => {
    render(<TransactionsPage />)

    // out: -20.00 and -10.00 USD at 19.50
    const flows = screen.getByRole('region', { name: 'Month flows' })
    expect(within(flows).getByText('+9,000.00')).toBeTruthy()
    expect(within(flows).getByText('−215.00')).toBeTruthy()
    expect(within(flows).getByText('+8,785.00')).toBeTruthy()
    expect(flows.textContent).toContain('TMT')
  })

  it('shows them in the wallet’s currency for one wallet', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await pick(user, wallets(), /Dollars/)

    const flows = screen.getByRole('region', { name: 'Month flows' })
    expect(within(flows).getByText('0.00')).toBeTruthy()
    expect(within(flows).getAllByText('−10.00')).toHaveLength(2)
    expect(flows.textContent).toContain('USD')
  })

  it('shows a row with its category, note, wallet, amount and the finish mark', () => {
    render(<TransactionsPage />)

    const taxi = rowOf('Today 18 December 2026', /Taxi/)
    expect(taxi.textContent).toContain('airport · Cash')
    expect(within(taxi).getByText('−20.00 TMT').className).toContain('text-danger')
    const open = rowOf('Yesterday 17 December 2026', /No category/)
    expect(open.textContent).toContain('lunch · Dollars')
    expect(within(open).getByText('to finish')).toBeTruthy()
  })

  it('names the wallet only when all wallets are shown', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await pick(user, wallets(), /Cash/)

    const taxi = rowOf('Today 18 December 2026', /Taxi/)
    expect(taxi.textContent).toContain('airport')
    expect(taxi.textContent).not.toContain('Cash')
  })

  describe('by keyboard', () => {
    it('moves through the transactions across days and shows the chosen one in the pane', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)

      await user.click(rowOf('Today 18 December 2026', /Taxi/))
      const pane = screen.getByRole('region', { name: 'Transaction' })
      expect(within(pane).getByText('airport')).toBeTruthy()

      await user.keyboard('j')
      expect(chosen()).toEqual(['transaction-b'])
      expect(valueOf('Amount').textContent).toBe('+9,000.00 TMT')
      await user.keyboard('{ArrowDown}')
      expect(chosen()).toEqual(['transaction-c'])
      expect(within(pane).getByText('lunch')).toBeTruthy()
      expect(screen.getByRole('button', { name: /No category/ }).matches(':focus')).toBe(true)
      await user.keyboard('{ArrowDown}')
      expect(chosen()).toEqual(['transaction-c'])
      await user.keyboard('k')
      expect(chosen()).toEqual(['transaction-b'])
      await user.keyboard('{ArrowUp}')
      expect(chosen()).toEqual(['transaction-a'])
    })

    it('goes back to the add pane with prefix n, and not with n alone', async () => {
      const user = userEvent.setup()
      render(<WithCommands />)

      await user.click(rowOf('Today 18 December 2026', /Taxi/))
      await user.keyboard('n')
      expect(chosen()).toEqual(['transaction-a'])
      await user.keyboard('{Control>}b{/Control}n')

      expect(chosen()).toEqual([])
      expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
      expect(quickLine().matches(':focus')).toBe(true)
    })

    it('goes back to the add pane with the Add button', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)

      await user.click(rowOf('Today 18 December 2026', /Taxi/))
      await user.click(screen.getByRole('button', { name: /^Add/ }))

      expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
      expect(quickLine().matches(':focus')).toBe(true)
    })
  })

  describe('while adding', () => {
    it('shows the month of the add pane’s date and scrolls to its day', () => {
      stored.settings = { 'add-pane-date': '2026-11-30' }
      render(<TransactionsPage />)

      const card = day('Monday 30 November 2026')
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
      expect(scrollIntoView.mock.contexts).toContain(card)
    })

    it('follows the add pane’s date to another month, also after the list stepped away', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)

      await user.click(screen.getByRole('button', { name: 'October' }))
      await user.click(dateButton())
      await user.click(within(calendar()!).getByRole('button', { name: '30 Nov 2026' }))

      expect(day('Monday 30 November 2026')).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Last month' }).getAttribute('aria-pressed')).toBe(
        'true',
      )
    })

    it('highlights a new line where it lands', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)

      await user.type(quickLine(), '/taxi 5{Enter}')

      const rows = within(day('Today 18 December 2026')).getAllByRole('button')
      expect(rows.map((row) => row.getAttribute('aria-current'))).toEqual([null, null, 'true'])
    })
  })

  describe('on a phone', () => {
    it('opens the pane over the list when a row is chosen and comes back with Back', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)
      // The pane around the list is what hides, and it has no role of its own.
      // eslint-disable-next-line testing-library/no-node-access
      const list = screen.getByRole('region', { name: 'Transactions' }).parentElement!
      expect(list.className).not.toMatch(/(^| )hidden/)

      await user.click(rowOf('Today 18 December 2026', /Taxi/))
      expect(list.className).toMatch(/(^| )hidden/)

      await user.click(screen.getByRole('button', { name: 'Back to the list' }))
      expect(list.className).not.toMatch(/(^| )hidden/)
    })
  })
})

const box = () => within(screen.getByRole('region', { name: 'Reads as' }))
/** A cell of "Reads as": its value, and the source that its tooltip says. */
function cell(field: string) {
  const term = box().getByText(field)
  return [term.nextSibling?.textContent, term.parentElement?.title]
}

describe('the Reads as box', () => {
  it('shows each field with where it came from while the line is typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20+15 $card date:12-17 ?')

    expect(cell('Category')).toEqual(['Taxi', 'typed'])
    expect(cell('Amount')).toEqual(['35.00 TMT', 'typed'])
    expect(cell('Wallet')).toEqual(['Card', 'typed, this line'])
    expect(cell('Date')).toEqual(['Thursday 17 December', 'typed'])
    expect(cell('To finish')).toEqual(['yes', 'typed'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('shows the date and wallet set at the top, and no category as to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20')

    expect(cell('Wallet')).toEqual(['Cash', 'set at the top'])
    expect(cell('Date')).toEqual(['Friday 18 December', 'set at the top'])
    expect(cell('To finish')).toEqual(['yes', 'no category'])
  })

  it('is empty before anything is typed', () => {
    render(<TransactionsPage />)

    expect(cell('Amount')).toEqual(['—', ''])
    expect(box().queryByText('ready, Enter saves')).toBeNull()
    expect(box().queryByText('cannot be read')).toBeNull()
  })

  it('says that a piece cannot be read, and leaves the reason to the line under the quick line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/mango 20 $bank')

    expect(box().getByText('cannot be read')).toBeTruthy()
    expect(box().queryByText('ready, Enter saves')).toBeNull()
    expect(box().queryByText(/no category/)).toBeNull()
  })
})

describe('the line under the quick line', () => {
  const hint = 'Enter saves · Shift+Enter a new line · Esc clears the line'

  it('starts with the word that cannot be read and its reason, and goes on with the hint', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea 5 /another')

    expect(statusText()).toBe(`/another: no category · ${hint}`)
    expect(screen.queryByText(/cannot be read:/)).toBeNull()
  })

  it('shows the first of several such words and counts the others, then the next one', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea 5 /mango $bank')
    expect(statusText()).toBe(`/mango: no category +1 more · ${hint}`)

    await user.clear(quickLine())
    await user.type(quickLine(), 'tea 5 /taxi $bank')
    expect(statusText()).toBe(`$bank: no wallet · ${hint}`)
  })

  it('starts with a warning, in the caution colour, only while no word is unreadable', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea 5 #trip #trip')
    expect(statusText()).toBe(`#trip twice, kept once · ${hint}`)
    expect(screen.getByText('#trip twice, kept once').className).toContain('text-caution')

    await user.type(quickLine(), ' ^renovation ^renovation')
    expect(statusText()).toBe(`#trip twice, kept once +1 more · ${hint}`)

    await user.type(quickLine(), ' /another')
    expect(statusText()).toBe(`/another: no category · ${hint}`)
    expect(screen.getByText('/another: no category').className).toContain('text-danger')
  })

  it('keeps only the count of a result of Enter after the word, so the reason is said once', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea 5 /another{Enter}')

    expect(statusText()).toBe('/another: no category · Nothing saved')
    expect(screen.getByText('Nothing saved').className).not.toContain('text-danger')
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('keeps whole, and in red, a result that has no word to point at', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea{Enter}')

    expect(statusText()).toBe('Nothing saved. Add an amount')
    expect(screen.getByText('Nothing saved. Add an amount').className).toContain('text-danger')
  })

  it('goes on after the word with which of several lines will stay', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tea 5{Shift>}{Enter}{/Shift}tea 5 /another')

    expect(statusText()).toBe('/another: no category · Enter saves 1 line · line 2 will stay')
  })

  it('has no reason of a word in a result, also with the cursor on a line without one', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('/mango 4', '/taxi'))
    expect(statusText()).toBe('/mango: no category · 0 saved, 2 left')

    putCursorAt(textarea().value.length)
    expect(statusText()).toBe('0 saved, 2 left')
  })

  it('keeps only the count of any result while the cursor is on a word that cannot be read', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('/taxi', '/mango 4'))
    expect(statusText()).toBe('0 saved, 2 left. Add an amount')

    putCursorAt(textarea().value.length)
    expect(statusText()).toBe('/mango: no category · 0 saved, 2 left')
  })
})

describe('entering the whole line', () => {
  it('saves a line wallet for that line only, and keeps the wallet at the top', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 $card ; at the door{Enter}')

    expect(addTransaction).toHaveBeenCalledWith({
      kind: 'transaction',
      date: '2026-12-18',
      walletId: 'card',
      amount: 2000,
      categoryId: 'taxi',
      itemId: null,
      productId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: 'at the door',
      toFinish: false,
      priceBeforeDiscount: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
      rate: null,
      quantity: null,
      unitId: null,
      sizeQuantity: null,
      sizeUnitId: null,
      periodStart: null,
      periodEnd: null,
    })
    expect(stored.settings['add-pane-wallet']).toBeUndefined()
  })

  it('saves a line with no category as to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: null, toFinish: true }),
    )
  })

  it('saves a line dated away from the top on its own day and names that day', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 date:12-01{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-01' }))
    expect(useUndoStore.getState().message?.text).toBe('Saved on Tuesday 1 December 2026.')
    expect(dateButton().textContent).toBe('Fri 18 Dec')
  })

  it('says nothing about the day when the line is on the day at the top', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20 date:12-18{Enter}')

    expect(useUndoStore.getState().message).toBeUndefined()
  })

  it('saves nothing for an unreadable piece, and says which', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 date:2026-02-30{Enter}')

    expect(screen.getByRole('status').textContent).toBe(
      'date:2026-02-30: not a day, such as date:12-18 · Nothing saved',
    )
    expect(addTransaction).not.toHaveBeenCalled()
  })
})

describe('a transfer', () => {
  const today = 'Today 18 December 2026'
  beforeEach(() => {
    stored.categories = [
      ...stored.categories,
      category('transfer', 'Transfer', { kind: null, icon: 'repeat', color: 'slate' }),
    ]
  })

  it('is read, saved with Enter and shown as one row, and joins no total', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '$cash > $card 520 #gift ; savings')
    expect([cell('From'), cell('To'), cell('Amount')]).toEqual([
      ['Cash', 'typed'],
      ['Card', 'typed'],
      ['520.00 TMT', 'typed'],
    ])
    await user.keyboard('{Enter}')

    expect(addTransfer).toHaveBeenCalledWith({
      kind: 'transfer',
      date: '2026-12-18',
      fromWalletId: 'cash',
      toWalletId: 'card',
      amountOut: 52_000,
      amountIn: null,
      tagIds: ['gift'],
      note: 'savings',
    })
    expect(quickLine()).toHaveProperty('value', '')
    const row = rowOf(today, /Cash → Card/)
    expect(row.textContent).toContain('#gift · savings')
    expect(within(row).getByText('520.00 TMT').className).not.toMatch(/text-(good|danger)/)
    expect(within(day(today)).getAllByRole('listitem')).toHaveLength(2)
    // The taxi and the day's total.
    expect(within(day(today)).getAllByText('−20.00 TMT')).toHaveLength(2)
    const flows = screen.getByRole('region', { name: 'Month flows' })
    expect(within(flows).getAllByText('−20.00')).toHaveLength(2)
    expect(screen.getByText('2 entered · 20.00 TMT out')).toBeTruthy()
  })

  it('is one wallet’s half in the list of that wallet, and counts there', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '$cash > $card 520{Enter}')

    await pick(user, wallets(), /Cash/)
    expect(rowOf(today, /To Card/).textContent).toContain('−520.00 TMT')
    expect(within(day(today)).getAllByText('−520.00 TMT')).toHaveLength(2)

    await pick(user, wallets(), /Card/)
    expect(rowOf(today, /From Cash/).textContent).toContain('+520.00 TMT')
    const flows = screen.getByRole('region', { name: 'Month flows' })
    expect(within(flows).getAllByText('+520.00')).toHaveLength(2)
  })

  it('holds two amounts between wallets of two currencies, and joins no total', async () => {
    stored.wallets = [...stored.wallets, wallet('usd', 'Dollars', 10_000, { currency: 'USD' })]
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    await user.type(quickLine(), '$dollars > $cash 100{Enter}')
    expect(screen.getByRole('status').textContent).toContain(
      'Add what arrived, such as = 1950, or the rate, such as rate:19.5',
    )
    expect(addTransfer).not.toHaveBeenCalled()
    await user.type(quickLine(), ' = 1950{Enter}')

    expect(addTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ amountOut: 10_000, amountIn: 195_000 }),
    )
    const row = rowOf(today, /Dollars → Cash/)
    expect(row.textContent).toContain('−100.00 USD')
    expect(row.textContent).toContain('+1,950.00 TMT')
    // The taxi and the day's total.
    expect(within(day(today)).getAllByText('−20.00 TMT')).toHaveLength(2)

    await pick(user, wallets(), /Dollars/)
    expect(rowOf(today, /To Cash/).textContent).toContain('−100.00 USD')
    await pick(user, wallets(), /Cash/)
    expect(rowOf(today, /From Dollars/).textContent).toContain('+1,950.00 TMT')
  })

  it('has its fee on its row, which counts as money out', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '$cash > $card 520 fee:5')
    expect(cell('Fee')).toEqual(['5.00 TMT', 'typed'])
    await user.keyboard('{Enter}')

    expect(addTransfer).toHaveBeenCalledWith(expect.objectContaining({ fee: 500 }))
    expect(within(day(today)).getAllByRole('listitem')).toHaveLength(1)
    expect(rowOf(today, /Cash → Card/).textContent).toContain('fee 5.00 TMT')
    expect(within(day(today)).getByText('−5.00 TMT')).toBeTruthy()
    const flows = screen.getByRole('region', { name: 'Month flows' })
    expect(within(flows).getAllByText('−5.00')).toHaveLength(2)

    await pick(user, wallets(), /Cash/)
    expect(rowOf(today, /To Card/).textContent).toContain('fee 5.00 TMT')
    expect(within(day(today)).getByText('−525.00 TMT')).toBeTruthy()

    await pick(user, wallets(), /Card/)
    expect(rowOf(today, /From Cash/).textContent).not.toContain('fee')
    expect(within(day(today)).getAllByText('+520.00 TMT')).toHaveLength(1)
  })

  it('is one stop for the arrows', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '$cash > $card 520 fee:5{Enter}')
    await user.type(quickLine(), '/taxi 7{Enter}')

    await user.click(rowOf(today, /−20\.00/))
    await user.keyboard('j')
    expect(chosen()).toEqual([rowOf(today, /Cash → Card/).id])
    await user.keyboard('j')
    expect(chosen()).toEqual([rowOf(today, /−7\.00/).id])
  })

  it('stays unsaved while a receipt is open and says why', async () => {
    stored.openReceipt = receiptOf('r1', { id: null })
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '$cash > $card 520{Enter}')

    expect(screen.getByRole('status').textContent).toBe(
      '>: a receipt holds only what was bought · Nothing saved',
    )
    expect(addTransfer).not.toHaveBeenCalled()
  })

  it.each([
    ['all wallets', undefined, /Cash → Card/, /−20\.00/],
    ['the from wallet', /Cash/, /To Card/, /−20\.00/],
    ['the to wallet', /Card/, /From Cash/, /−30\.00/],
  ])(
    'is deleted whole with prefix x and comes back with prefix u in the list of %s',
    async (_name, name, title, nextRow) => {
      const user = userEvent.setup()
      render(<WithCommands />)
      await user.type(quickLine(), '$cash > $card 520 fee:5{Enter}')
      await user.type(quickLine(), '/taxi 20{Enter}')
      await user.type(quickLine(), '$card /taxi 30{Enter}')
      if (name) {
        await pick(user, wallets(), name)
      }
      const listed = () =>
        within(day(today))
          .getAllByRole('listitem')
          .map(({ textContent }) => textContent)
      const before = listed()
      await user.click(rowOf(today, title))

      await prefix(user, 'x')
      expect(deleteMany).toHaveBeenCalledOnce()
      expect(undoNow().text).toBe('Transfer deleted.')
      expect(listed()).toEqual(before.slice(1))
      const next = rowOf(today, nextRow).id
      expect(chosen()).toEqual([next])
      expect(focusedButton()).toBe(next)

      await prefix(user, 'u')
      expect(restoreMany).toHaveBeenCalledOnce()
      expect(listed()).toEqual(before)
    },
  )

  it('says why when it cannot come back', async () => {
    restoreMany.mockRejectedValue(
      new IntegrityError('“Card” is archived. Bring it back to use it.'),
    )
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '$cash > $card 520{Enter}')
    await user.click(rowOf(today, /Cash → Card/))

    await prefix(user, 'x')
    await prefix(user, 'u')
    expect(undoNow().text).toBe('Not undone. “Card” is archived. Bring it back to use it.')
  })

  it('offers wallets after $ on both sides', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '$ca')
    expect(options()).toEqual(['Cash', 'Card'])
    await user.keyboard('{Escape}')
    await user.type(quickLine(), 'sh > $car')
    expect(options()).toEqual(['Card'])
  })
})

describe('items', () => {
  it('reads a known item, fills its last category and says where it came from', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato 11.64')

    expect(cell('Item')).toEqual(['Potato', 'typed'])
    expect(cell('Category')).toEqual(['Taxi', 'last with Potato'])
    expect(cell('To finish')).toEqual(['no', ''])

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'potato', categoryId: 'taxi', amount: 1164 }),
    )
  })

  it('keeps a category that is typed over the one filled in', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato 5 /salary')

    expect(cell('Category')).toEqual(['Salary', 'typed'])
  })

  it('takes an unknown item as new, and saves it with the line on Enter', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'mango 5')
    expect(cell('Item')).toEqual(['mango', 'new'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        itemId: 'new:item:mango',
        newNames: [{ list: 'item', name: 'mango', id: 'new:item:mango' }],
      }),
    )
    // The write of the transaction makes it.
    expect(addItem).not.toHaveBeenCalled()
    expect(statusText()).toBe('Saved. New item mango')
  })

  it('shows the item as the title of its row, with the category under it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato 11.64{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('Potato')).toBeTruthy()
    expect(within(card).getByText('Taxi · Cash')).toBeTruthy()
  })
})

const suggestions = () => screen.queryByRole('listbox', { name: 'Suggestions' })
const options = () =>
  within(suggestions()!)
    .getAllByRole('option')
    .map((option) => option.textContent)
const picked = () =>
  within(suggestions()!)
    .queryAllByRole('option', { selected: true })
    .map((option) => option.textContent)

describe('suggestions', () => {
  it('show the items for the name at the end of the line, with "Create …" last', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 br')

    expect(options()).toEqual(['Bread', 'Create item “br”', 'Create product “br” of …'])
    expect(picked()).toEqual(['Bread'])
  })

  it('show active categories after / and active wallets after $, and never create them', async () => {
    stored.categories = [
      category('taxi', 'Taxi'),
      category('old', 'Taxi old', { archived: 1 }),
      category('child', 'Taxi night', { parentId: 'taxi' }),
    ]
    stored.wallets = [wallet('cash', 'Cash', 0), wallet('old', 'Old', 0, { archived: 1 })]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/ta')
    expect(options()).toEqual(['Taxi', 'Taxi night'])
    await user.clear(quickLine())
    await user.type(quickLine(), '$o')
    expect(suggestions()).toBeNull()
    await user.clear(quickLine())
    await user.type(quickLine(), '$c')
    expect(options()).toEqual(['Cash'])
  })

  it('are gone once the name is followed by a space or an amount', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'bread ')
    expect(suggestions()).toBeNull()
    await user.type(quickLine(), '5')
    expect(suggestions()).toBeNull()
  })

  it('are chosen with Up and Down, and Tab takes the chosen one', async () => {
    stored.items = [
      { id: 'potato', name: 'Potato', parentId: null },
      { id: 'roast', name: 'Pot roast', parentId: null },
    ]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 po')
    expect(picked()).toEqual(['Potato kg'])
    await user.keyboard('{ArrowDown}')
    expect(picked()).toEqual(['Pot roast'])
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(picked()).toEqual(['Create product “po” of …'])
    await user.keyboard('{ArrowDown}{ArrowDown}{Tab}')

    expect(quickLine()).toHaveProperty('value', '5 Pot roast ')
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('close on Esc, which keeps the text, and open again with the next letter', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/ta{Escape}')
    expect(suggestions()).toBeNull()
    expect(quickLine()).toHaveProperty('value', '/ta')
    expect(quickLine().matches(':focus')).toBe(true)

    await user.keyboard('x{Backspace}')
    expect(options()).toEqual(['Taxi'])
    await user.keyboard('{Escape}{Escape}')
    expect(quickLine()).toHaveProperty('value', '')
  })

  it('are taken by a click', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/ta')
    await user.click(screen.getByRole('option', { name: 'Taxi' }))

    expect(quickLine()).toHaveProperty('value', '/Taxi ')
    expect(quickLine().matches(':focus')).toBe(true)
  })

  it('take the chosen one on Enter, which does not save the line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 br{Enter}')

    expect(quickLine()).toHaveProperty('value', '5 Bread ')
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('enter the line in one press when the chosen one equals what was typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 BREAD{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'bread', amount: 500 }),
    )
    expect(quickLine()).toHaveProperty('value', '')
  })

  it('never take "Create …" on Enter unless the arrows chose it: the line is entered', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 mango{Enter}')

    expect(addItem).not.toHaveBeenCalled()
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'new:item:mango' }),
    )
    expect(quickLine()).toHaveProperty('value', '')
  })

  it('take a name that only contains the typed text on Enter, and create it away from the cursor', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'tat{Enter}')
    expect(quickLine()).toHaveProperty('value', 'Potato ')
    expect(addTransaction).not.toHaveBeenCalled()

    await user.clear(quickLine())
    await user.type(quickLine(), 'pota 5{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'new:item:pota' }),
    )
  })

  it('create the name at the cursor on Enter once Esc closed them', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 pota{Escape}{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'new:item:pota' }),
    )
  })

  it('take "Create …" on Enter after the arrows chose it, and then read the new item', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 mango{ArrowDown}{Enter}')

    expect(addItem).toHaveBeenCalledWith('mango')
    expect(addTransaction).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '5 mango ')
    expect(cell('Item')).toEqual(['mango', 'typed'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('take "Create …" directly on Tab', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 mango{Tab}')

    expect(addItem).toHaveBeenCalledWith('mango')
    expect(quickLine()).toHaveProperty('value', '5 mango ')
    expect(quickLine().matches(':focus')).toBe(true)
  })

  it('take the chosen one, not "Create …", on Tab when there is another', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 br{Tab}')

    expect(addItem).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '5 Bread ')
  })

  it('say why when the item cannot be created', async () => {
    addItem.mockRejectedValue(new IntegrityError('Another item already has this name.'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 mango{Tab}')

    expect(screen.getByRole('status').textContent).toContain('Another item already has this name.')
    expect(quickLine()).toHaveProperty('value', '5 mango')
  })

  it('say so when creating the item fails', async () => {
    addItem.mockRejectedValue(new Error('the disk is full'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '5 mango{Tab}')

    expect(screen.getByRole('status').textContent).toContain(
      'Nothing saved: could not create the item',
    )
    expect(screen.getByRole('status').textContent).not.toContain('could not create the item.')
  })
})

describe('people', () => {
  it('shows the people typed in Reads as, with their source', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@wife @my_son 20')

    expect(cell('People')).toEqual(['@My_son @Wife', 'typed'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('warns of a person typed twice above the red lines, and still saves', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@wife @Wife 20')
    expect(screen.getByText('@Wife twice, kept once')).toBeTruthy()

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ personIds: ['wife'] }))
  })

  it('takes an unknown person as new, and names it in the saved message', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@Ali mango 20')
    expect(cell('People')).toEqual(['@Ali', 'new'])

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ personIds: ['new:person:ali'] }),
    )
    expect(addPerson).not.toHaveBeenCalled()
    expect(statusText()).toBe('Saved. New person Ali, new item mango')
  })

  it('suggests from the people list after @, and writes the taken name with _', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 @my')

    expect(options()).toEqual(['My son', 'Create “my”'])
    await user.keyboard('{Tab}')
    expect(quickLine()).toHaveProperty('value', '20 @My_son ')
    expect(addPerson).not.toHaveBeenCalled()
  })

  it('takes "Create …" for a person on Tab, keeping the letter case typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 @Aunt_Zara{Tab}')

    expect(addPerson).toHaveBeenCalledWith('Aunt Zara')
    expect(addItem).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '20 @Aunt_Zara ')
    expect(cell('People')).toEqual(['@Aunt_Zara', 'typed'])
  })

  it('keeps what is typed while "Create …" is still being made', async () => {
    let created!: () => void
    addPerson.mockImplementation(
      (name: string) =>
        new Promise((resolve) => {
          created = () => {
            resolve({ id: `new-${name}`, name })
          }
        }),
    )
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@ali{Tab} @bo')
    await act(async () => {
      created()
      await Promise.resolve()
    })

    expect(quickLine()).toHaveProperty('value', '@ali @bo')
  })

  it('takes "Create …" for a person on Enter only after the arrows moved onto it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 @ali{ArrowDown}{Enter}')

    expect(addPerson).toHaveBeenCalledWith('ali')
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('says why when the person cannot be created', async () => {
    addPerson.mockRejectedValue(new IntegrityError('Another person already has this name.'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 @ali{Tab}')

    expect(screen.getByRole('status').textContent).toContain(
      'Another person already has this name.',
    )
  })

  it('shows a saved line with two people in its day-card row, in the grid and in the details pane', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@wife @my_son /taxi 20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ personIds: ['wife', 'my-son'] }),
    )
    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('@My_son @Wife · Cash')).toBeTruthy()
    expect(
      within(screen.getByRole('grid', { name: 'Just entered' })).getByText('@My_son @Wife'),
    ).toBeTruthy()

    await user.click(within(card).getByRole('button'))
    expect(within(valueOf('People')).getByText('@My_son @Wife')).toBeTruthy()
    expect(within(pane()).getByText('20.00 /Taxi $Cash @My_son @Wife date:2026-12-18')).toBeTruthy()
  })
})

describe('tags', () => {
  it('shows the tags typed in Reads as, with their source', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '#home-ag #my_tag 20')

    expect(cell('Tags')).toEqual(['#home-ag #My_tag', 'typed'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('warns of a tag typed twice above the red lines, and still saves', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '#gift #Gift 20')
    expect(screen.getByText('#Gift twice, kept once')).toBeTruthy()

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ tagIds: ['gift'] }))
  })

  it('takes an unknown tag as new, and keeps its "Create …" off a plain Enter', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 #bribe')
    expect(cell('Tags')).toEqual(['#bribe', 'new'])

    await user.keyboard('{Enter}')
    expect(addTag).not.toHaveBeenCalled()
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ tagIds: ['new:tag:bribe'] }),
    )
  })

  it('suggests from the tags list after #, and writes the taken name with _', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 #my')

    expect(options()).toEqual(['My tag', 'Create “my”'])
    await user.keyboard('{Tab}')
    expect(quickLine()).toHaveProperty('value', '20 #My_tag ')
    expect(addTag).not.toHaveBeenCalled()
  })

  it('takes "Create …" for a tag on Tab, keeping the letter case typed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 #Bribe_Fee{Tab}')

    expect(addTag).toHaveBeenCalledWith('Bribe Fee')
    expect(addPerson).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '20 #Bribe_Fee ')
    expect(cell('Tags')).toEqual(['#Bribe_Fee', 'typed'])
  })

  it('says why when the tag cannot be created', async () => {
    addTag.mockRejectedValue(new IntegrityError('Another tag already has this name.'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 #bribe{Tab}')

    expect(screen.getByRole('status').textContent).toContain('Another tag already has this name.')
  })

  it('saves a line with two people and two tags, and shows both in its row, the grid and the details pane', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '@wife @my_son #home-ag #gift /taxi 20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ personIds: ['wife', 'my-son'], tagIds: ['home-ag', 'gift'] }),
    )
    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('@My_son @Wife · #gift #home-ag · Cash')).toBeTruthy()
    expect(
      within(screen.getByRole('grid', { name: 'Just entered' })).getByText('#gift #home-ag'),
    ).toBeTruthy()

    await user.click(within(card).getByRole('button'))
    expect(within(valueOf('Tags')).getByText('#gift #home-ag')).toBeTruthy()
    expect(
      within(pane()).getByText('20.00 /Taxi $Cash @My_son @Wife #gift #home-ag date:2026-12-18'),
    ).toBeTruthy()
  })
})

describe('events and shops', () => {
  it('shows the event and the shop typed in Reads as, with their source', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '^ramadan_2026 shop:ak_gaya potato 40')

    expect(cell('Event')).toEqual(['^Ramadan_2026', 'typed'])
    expect(cell('Shop')).toEqual(['shop:Ak_gaya', 'typed'])
    expect(box().getByText('ready, Enter saves')).toBeTruthy()
  })

  it('saves the event and the shop with the line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '^renovation shop:bereket_bazaar 40{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: 'renovation', shopId: 'bereket' }),
    )
  })

  it.each([
    ['^renovation ^ramadan_2026 40', '^ramadan_2026: a line has one event'],
    ['shop:ak_gaya shop:bereket_bazaar 40', 'shop:bereket_bazaar: a line has one shop'],
  ])('cannot save %s, and says why', async (line, reason) => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), line)
    await user.keyboard('{Enter}')

    expect(screen.getByRole('status').textContent).toBe(`${reason} · Nothing saved`)
    expect(addTransaction).not.toHaveBeenCalled()
    expect(addEvent).not.toHaveBeenCalled()
    expect(addShop).not.toHaveBeenCalled()
  })

  it('warns of the same event typed twice, and still saves', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '^renovation ^Renovation 20')
    expect(screen.getByText('^Renovation twice, kept once')).toBeTruthy()

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'renovation' }))
  })

  it('suggests from the events and the shops, and writes the taken name with _', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 ^ra')
    expect(options()).toEqual(['Ramadan 2026', 'Create “ra”'])
    await user.keyboard('{Tab}')
    expect(quickLine()).toHaveProperty('value', '20 ^Ramadan_2026 ')

    await user.type(quickLine(), 'shop:bere')
    expect(options()).toEqual(['Bereket bazaar', 'Create “bere”'])
    await user.keyboard('{Tab}')
    expect(quickLine()).toHaveProperty('value', '20 ^Ramadan_2026 shop:Bereket_bazaar ')
    expect(addEvent).not.toHaveBeenCalled()
    expect(addShop).not.toHaveBeenCalled()
  })

  it('takes "Create …" for an event and a shop on Tab, making an event with no dates', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 ^Eid_2027{Tab}')
    await user.type(quickLine(), 'shop:Gul_bazaar{Tab}')

    expect(addEvent).toHaveBeenCalledWith('Eid 2027')
    expect(addShop).toHaveBeenCalledWith('Gul bazaar')
    expect(addItem).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '20 ^Eid_2027 shop:Gul_bazaar ')
    expect(cell('Event')).toEqual(['^Eid_2027', 'typed'])
  })

  it('takes an unknown event and shop as new', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 ^Eid_2027 shop:Kopetdag')
    expect(cell('Event')).toEqual(['^Eid_2027', 'new'])
    expect(cell('Shop')).toEqual(['shop:Kopetdag', 'new'])

    await user.keyboard('{Escape}{Enter}')
    expect(addEvent).not.toHaveBeenCalled()
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: 'new:event:eid 2027', shopId: 'new:shop:kopetdag' }),
    )
  })

  it('says why when the shop cannot be created', async () => {
    addShop.mockRejectedValue(new IntegrityError('Another shop already has this name.'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 shop:gul{Tab}')

    expect(screen.getByRole('status').textContent).toContain('Another shop already has this name.')
  })

  it('shows the event in the day-card row and the grid, and both in the details pane, but the shop not in the row', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '^ramadan_2026 shop:ak_gaya /taxi 20{Enter}')

    const card = screen.getByRole('region', { name: 'Today 18 December 2026' })
    expect(within(card).getByText('^Ramadan_2026 · Cash')).toBeTruthy()
    const grid = within(screen.getByRole('grid', { name: 'Just entered' }))
    expect(grid.getByText('^Ramadan_2026')).toBeTruthy()
    expect(grid.getByText('shop:Ak_gaya')).toBeTruthy()

    await user.click(within(card).getByRole('button'))
    expect(within(valueOf('Event')).getByText('^Ramadan_2026')).toBeTruthy()
    expect(within(valueOf('Shop')).getByText('shop:Ak_gaya')).toBeTruthy()
    expect(
      within(pane()).getByText('20.00 /Taxi $Cash ^Ramadan_2026 shop:Ak_gaya date:2026-12-18'),
    ).toBeTruthy()
  })
})

const examples = () => screen.queryByRole('list', { name: 'Example lines' })

const statusText = () => screen.getByRole('status').textContent
const textarea = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Quick line' })
const joined = (...typed: string[]) => typed.join('\n')
// happy-dom moves the cursor without the event that a browser sends.
const putCursorAt = (at: number) => {
  textarea().setSelectionRange(at, at)
  fireEvent(document, new Event('selectionchange'))
}
const savedAmounts = () =>
  addTransaction.mock.calls.map(([draft]) => (draft as { amount: number }).amount)

const itemField = () => screen.getByRole<HTMLInputElement>('textbox', { name: /^Item of/ })

describe('a product', () => {
  beforeEach(() => {
    stored.categories = [category('taxi', 'Taxi'), category('household', 'Household')]
    stored.items = [
      { id: 'potato', name: 'Potato', parentId: null },
      { id: 'powder', name: 'Washing powder', parentId: null },
    ]
    stored.products = [
      {
        id: 'persil',
        name: 'Persil 3kg',
        itemId: 'powder',
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      },
    ]
    stored.lastProductCategories = [{ productId: 'persil', categoryId: 'household' }]
    stored.lastUnits = []
  })

  it('keeps its size when its usual unit is typed, so its last price shows', async () => {
    stored.purchases = [
      {
        itemId: 'powder',
        productId: 'persil',
        amount: -30_000,
        currency: 'TMT',
        quantity: 1000,
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
        shopId: null,
        date: '2026-12-12',
        createdAt: '2026-12-12T10:00:00.000Z',
      },
    ]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'persil 3kg x1 pack 185')

    expect(box().getByText('1 pack (3 kg)')).toBeTruthy()
    expect(box().getByTitle('typed, usual size')).toBeTruthy()
    expect(screen.getByText('last 300.00/pack, 12 Dec')).toBeTruthy()
  })

  it('is picked in the quick line, fills the rest but the amount, and shows wherever the row does', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'pers')
    const groups = within(suggestions()!).getAllByRole('group')
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['Products', 'Create'])
    expect(picked()).toEqual(['Persil 3kg Washing powder pack (3 kg)'])
    await user.keyboard('{Enter}x1')
    expect(quickLine().value).toBe('Persil 3kg x1')
    expect(box().getByText('1 pack (3 kg)')).toBeTruthy()
    expect(box().getByTitle('last with Persil 3kg')).toBeTruthy()
    expect(box().getByText('needed')).toBeTruthy()
    await user.keyboard(' 185{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'persil',
        itemId: 'powder',
        categoryId: 'household',
        amount: 18_500,
        quantity: 1000,
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      }),
    )
    expect(screen.getByRole('gridcell', { name: 'Washing powder Persil 3kg' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /^Persil 3kg 1 pack/ }))
    expect(screen.getByRole('row', { name: /^Item Washing powder/ })).toBeTruthy()
    expect(screen.getByRole('row', { name: /^Product Persil 3kg/ })).toBeTruthy()
    expect(screen.getByText(/^Persil 3kg x1 pack \(3 kg\) 185\.00/)).toBeTruthy()
  })

  it('leaves Enter to the line when an item has the whole name typed', async () => {
    stored.products = [{ ...(stored.products[0] as object), name: 'Lays potato chips' }]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20 potato{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ itemId: 'potato', productId: null }),
    )
  })

  it('is created under the item chosen in its item field, and its name goes in the line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '260 ariel 4kg{ArrowUp}{Enter}')
    expect(hasFocus(itemField())).toBe(true)
    expect(itemField().value).toBe('')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('alert').textContent).toBe('needs an item')
    await user.keyboard('wash')
    expect(options()).toEqual(['Washing powder', 'Create item “wash”'])
    await user.keyboard('{Enter}')

    await waitFor(() => expect(quickLine().value).toBe('260 ariel 4kg '))
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'ariel 4kg', itemId: 'powder' })
    expect(hasFocus(quickLine())).toBe(true)
    expect(box().getByText('Washing powder')).toBeTruthy()
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('is created under an item made in the same step', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'lenor')
    await user.click(screen.getByRole('option', { name: 'Create product “lenor” of …' }))
    await user.keyboard('Softener{Enter}')
    expect(addItem).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toContain('no item')
    await user.keyboard('{Tab}')

    await waitFor(() => expect(quickLine().value).toBe('lenor '))
    expect(addItem).toHaveBeenCalledExactlyOnceWith('Softener')
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'lenor', itemId: 'new-Softener' })
  })

  it('is not created on Esc, which goes back to the line and its suggestions', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'lenor{ArrowUp}{Enter}wash{Escape}')
    expect(quickLine().value).toBe('lenor')
    expect(hasFocus(quickLine())).toBe(true)
    expect(options()).toEqual(['Create item “lenor”', 'Create product “lenor” of …'])
    expect(addProduct).not.toHaveBeenCalled()
  })

  it('is not created, and the step ends, when the keyboard goes elsewhere', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'lenor{ArrowUp}{Enter}wash')
    await user.click(quickLine())
    expect(screen.queryByRole('textbox', { name: /^Item of/ })).toBeNull()
    expect(quickLine().value).toBe('lenor')
    expect(addProduct).not.toHaveBeenCalled()
  })

  it('says why in the step when it cannot be created', async () => {
    addProduct.mockRejectedValue(new IntegrityError('An item already has this name.'))
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'lenor{ArrowUp}{Enter}wash{Enter}')
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('An item already has this name.'),
    )
    expect(itemField().value).toBe('wash')
  })

  it('is picked in the item cell, where it sets the item and fills an empty row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}{Enter}pers')
    expect(picked()).toEqual(['Persil 3kg Washing powder pack (3 kg)'])
    expect(options()).toContain('Create product “pers” of …')

    await user.keyboard('{Tab}')
    expect(quantityCells()).toEqual(['', 'pack'])
    expect(within(grid()).getByText('Household')).toBeTruthy()
    expect(addTransaction).not.toHaveBeenCalled()

    await user.keyboard('2{Tab}ll370{Enter}')
    expect(addTransaction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        amount: 37_000,
        itemId: 'powder',
        productId: 'persil',
        categoryId: 'household',
        quantity: 2000,
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      }),
    )
  })

  it('is not told that a unit was typed when an item picked before it, or a repeat, filled it', async () => {
    stored.products = [...stored.products, { id: 'ariel', name: 'Ariel', itemId: 'powder' }]
    stored.lastUnits = [{ itemId: 'potato', unitId: 'kg' }]
    const user = userEvent.setup()
    render(<WithCommands />)
    const filled = { productId: 'ariel', quantity: 2000, unitId: 'kg', unitFilled: true }

    await user.keyboard('{Alt>}r{/Alt}{Enter}potato{Tab}h{Enter}ariel{Tab}2{Tab}ll370{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(expect.objectContaining(filled))
    await user.keyboard('{Alt>}a{/Alt}2{Tab}ll370{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(expect.objectContaining(filled))

    await user.keyboard('{Alt>}a{/Alt}2{Tab}{Enter}pack{Tab}l370{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ ...filled, unitId: 'unit-pack', unitFilled: false }),
    )
  })

  it('is not told that a unit was typed when the item of a saved row fills it', async () => {
    stored.products = [...stored.products, { id: 'ariel', name: 'Ariel', itemId: 'powder' }]
    stored.lastUnits = [{ itemId: 'powder', unitId: 'kg' }]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'ariel x2 370{Enter}')
    await prefix(user, '2')

    await user.keyboard('{Enter}washing powder{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      itemId: 'powder',
      unitId: 'kg',
      unitFilled: true,
    })
  })

  it('goes from a saved row when another item is picked, and when the cell is emptied', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'persil 3kg 185{Enter}')
    await prefix(user, '2')

    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Edit item')).toHaveProperty('value', 'Persil 3kg')
    await user.keyboard('potato{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { itemId: 'potato', productId: null })

    await user.keyboard('{Enter}persil 3kg{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      itemId: 'powder',
      productId: 'persil',
    })
    await user.keyboard('{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { itemId: null, productId: null })
    expect(selectedCell().textContent).toBe('')
  })

  it('fills the unit of a saved row that has a quantity and none', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x2 370{Enter}')
    await prefix(user, '2')

    await user.keyboard('{Enter}persil 3kg{Enter}')
    expect(quantityCells()).toEqual(['2', 'pack'])
    expect(stored.rows![0]!.amount).toBe(-37_000)
  })

  it('fills a category whose cell holds a refused text, which goes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}lllll{Enter}fun{Enter}')
    await user.keyboard('hhhhh{Enter}persil 3kg{Enter}')
    expect(within(grid()).queryByText('fun')).toBeNull()
    expect(within(grid()).getByText('Household')).toBeTruthy()
  })

  it('is created from the item cell, and put on the row before the screen has it', async () => {
    addProduct.mockResolvedValue({ id: 'ariel' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 260{Enter}')
    await prefix(user, '2')

    await user.keyboard('{Enter}ariel 4kg{ArrowUp}{Enter}')
    expect(hasFocus(itemField())).toBe(true)
    await user.keyboard('wash{Escape}')
    expect(hasFocus(screen.getByLabelText('Edit item'))).toBe(true)
    expect(screen.getByLabelText('Edit item')).toHaveProperty('value', 'ariel 4kg')
    expect(addProduct).not.toHaveBeenCalled()

    await user.keyboard('{Enter}wash{Enter}')
    await waitFor(() =>
      expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', {
        itemId: 'powder',
        productId: 'ariel',
      }),
    )
    expect(addProduct).toHaveBeenCalledExactlyOnceWith({ name: 'ariel 4kg', itemId: 'powder' })
    expect(screen.queryByRole('textbox', { name: /^Item of/ })).toBeNull()
  })

  it('leaves its text in the item cell, refused, when the prefix moves away from its item field', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 260{Enter}')
    await prefix(user, '2')

    await user.keyboard('{Enter}ariel 4kg{ArrowUp}{Enter}wash')
    await prefix(user, '3')
    expect(hasFocus(quickLine())).toBe(true)
    expect(screen.queryByLabelText('Edit item')).toBeNull()
    expect(within(grid()).getByText('ariel 4kg')).toBeTruthy()
    expect(screen.getByTitle('no product')).toBeTruthy()
    expect(addProduct).not.toHaveBeenCalled()
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('is picked in the Item row of the details', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 185{Enter}')
    await user.click(screen.getByRole('button', { name: /Potato/ }))
    await prefix(user, '2')

    await user.keyboard('{Enter}pers')
    expect(options()).toEqual([
      'Persil 3kg Washing powder pack (3 kg)',
      'Create item “pers”',
      'Create product “pers” of …',
    ])
    await user.keyboard('{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      itemId: 'powder',
      productId: 'persil',
    })
    expect(screen.getByRole('row', { name: /^Item Washing powder/ })).toBeTruthy()
    expect(screen.getByRole('row', { name: /^Product Persil 3kg/ })).toBeTruthy()
  })

  it('comes and goes in the details without moving the field that Tab and Enter lead to', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 185{Enter}')
    await user.click(screen.getByRole('button', { name: /Potato/ }))
    await prefix(user, '2')

    await user.keyboard('{Enter}persil 3kg{Tab}')
    expect(screen.getByRole('row', { name: /^Product Persil 3kg/ })).toBeTruthy()
    expect(current()).toBe(valueOf('Category'))

    await user.keyboard('kk{Enter}potato{Tab}')
    expect(screen.queryByRole('row', { name: /^Product/ })).toBeNull()
    expect(current()).toBe(valueOf('Category'))

    await user.keyboard('k{Enter}persil 3kg{Enter}')
    expect(current()).toBe(valueOf('Item'))
  })

  it('fills its usual unit and size, which the grid shows', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'persil 3kg x1 185{Enter}')
    const cells = within(within(grid()).getAllByRole('row')[1]!).getAllByRole('gridcell')
    expect(cells.slice(1, 4).map(({ textContent }) => textContent)).toEqual(['1', 'pack', '3 kg'])
  })

  it('is copied with its item in a repeated row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'persil 3kg x1 185{Enter}')
    await user.keyboard('{Alt>}a{/Alt}2{Tab}ll370{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ itemId: 'powder', productId: 'persil', quantity: 2000 }),
    )
  })
})

const chip = () => screen.queryByRole('button', { name: 'Tab 300.00' })

describe('the last price', () => {
  const potatoPacks = {
    itemId: 'potato',
    productId: null,
    amount: -30_000,
    currency: 'TMT',
    quantity: 2000,
    unitId: 'unit-pack',
    sizeQuantity: null,
    sizeUnitId: null,
    shopId: 'ak-gaya',
    date: '2026-12-12',
    createdAt: '2026-12-12T10:00:00.000Z',
  }

  beforeEach(() => {
    stored.purchases = [potatoPacks]
  })

  it('shows as soon as the line has the item, and not in "Reads as"', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'bread')
    expect(screen.queryByText(/^last /)).toBeNull()
    await user.clear(quickLine())
    await user.type(quickLine(), 'potato')

    expect(screen.getByText('last 150.00/pack at Ak gaya, 12 Dec')).toBeTruthy()
    expect(
      within(screen.getByRole('region', { name: 'Reads as' })).queryByText(/150\.00/),
    ).toBeNull()

    await user.type(quickLine(), ' shop:ak_gaya')
    expect(screen.getByText('last 150.00/pack here, 12 Dec')).toBeTruthy()
  })

  it('has its proposal written by Tab, and saved only then', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x2 pack ')
    expect(chip()).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(addTransaction).not.toHaveBeenCalled()

    await user.keyboard('{Tab}')
    expect(quickLine().value).toBe('potato x2 pack 300.00')
    expect(quickLine().matches(':focus')).toBe(true)
    expect(chip()).toBeNull()

    await user.keyboard('{Enter}')
    await waitFor(() =>
      expect(addTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ itemId: 'potato', amount: 30_000, quantity: 2000 }),
      ),
    )
  })

  it('leaves Tab to the open suggestions', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x2 pack')
    expect(screen.getByRole('option', { name: 'pack' })).toBeTruthy()
    expect(chip()).toBeNull()
    await user.keyboard('{Tab}')
    expect(quickLine().value).toBe('potato x2 pack ')

    await user.keyboard('{Tab}')
    expect(quickLine().value).toBe('potato x2 pack 300.00')
  })

  it('writes the proposal before a note and into its own line, by a click too', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    fireEvent.change(quickLine(), {
      target: { value: 'potato x2 pack ; big ones\n/taxi 5', selectionStart: 10 },
    })
    quickLine().setSelectionRange(10, 10)
    fireEvent.select(quickLine())
    await user.click(chip()!)

    expect(quickLine().value).toBe('potato x2 pack 300.00 ; big ones\n/taxi 5')
    expect(quickLine().selectionStart).toBe('potato x2 pack 300.00'.length)
  })

  it('proposes nothing once an amount is typed, or for a measure', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x2 pack 250')
    expect(screen.getByText(/^last 150\.00/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Tab/ })).toBeNull()

    stored.purchases = [{ ...potatoPacks, unitId: 'kg' }]
    await user.clear(quickLine())
    await user.type(quickLine(), 'potato x2 kg ')
    expect(screen.getByText(/^last 150\.00\/kg/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Tab/ })).toBeNull()
  })
})

describe('the quantity', () => {
  it('shows in Reads as, with the unit filled from the item', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x1.21 11.64')
    expect(box().getByText('1.21 kg')).toBeTruthy()
    expect(box().getByTitle('unit last with Potato')).toBeTruthy()

    await user.type(quickLine(), ' x2')
    expect(screen.getByText(/a line has one quantity/)).toBeTruthy()
  })

  it('is multiplied by a price per unit, and only the amount is saved', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x1.21 kg *9.62')
    expect(box().getByText('11.64 TMT')).toBeTruthy()
    expect(box().getByTitle('1.21 × 9.62')).toBeTruthy()
    await user.keyboard('{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1164, quantity: 1210, unitId: 'kg' }),
    )
    await user.click(screen.getByRole('button', { name: /Potato 1\.21 kg/ }))
    expect(screen.getByText(/^Potato x1\.21 kg 11\.64 \/Taxi/)).toBeTruthy()
  })

  it('makes a unit from the word after the quantity and in the size, and saves the line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 300 x2 bag')
    expect(options()).toEqual(['Create unit “bag”'])
    await user.keyboard('{Tab}')
    await waitFor(() => expect(quickLine()).toHaveProperty('value', '/taxi 300 x2 bag '))
    await user.type(quickLine(), '(40 item')
    await user.keyboard('{Tab}')
    await waitFor(() => expect(quickLine()).toHaveProperty('value', '/taxi 300 x2 bag (40 item '))
    await user.type(quickLine(), '){Enter}')

    expect(addUnit.mock.calls).toEqual([['bag'], ['item']])
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 30_000,
        quantity: 2000,
        unitId: 'new-bag',
        sizeQuantity: 40_000,
        sizeUnitId: 'new-item',
      }),
    )
  })

  it('shows after the item in the day card, and in the details with the price per unit', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x1.21 kg 11.64{Enter}')
    await user.click(screen.getByRole('button', { name: /Potato 1\.21 kg/ }))

    const value = (name: string) =>
      within(screen.getByRole('row', { name: new RegExp(`^${name}`) })).getAllByRole('gridcell')[0]!
        .textContent
    expect(value('Quantity')).toBe('1.21 kg')
    expect(value('Price per unit')).toBe('9.62 TMT per kg')
    expect(screen.getByText(/^Potato x1\.21 kg 11\.64 \/Taxi/)).toBeTruthy()
  })

  it('shows no price per unit for a transaction with none', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.click(screen.getByRole('button', { name: /Taxi/ }))

    expect(screen.getByRole('row', { name: /^Quantity/ })).toBeTruthy()
    expect(screen.queryByRole('row', { name: /^Price per unit/ })).toBeNull()
  })

  it('is not sent, and so is kept, when another cell of the row is fixed', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x1.21 kg 11.64{Enter}')
    await user.click(screen.getByRole('gridcell', { name: '−11.64 TMT' }))
    await user.keyboard('12{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t1', { amount: 1200 })
  })

  it('sets the number, the unit and the size from the whole text in Qty, and is cleared with it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 300{Enter}')
    await prefix(user, '2')

    await user.keyboard('l{Enter}x2 pack (40 kg){Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      quantity: 2000,
      unitId: 'unit-pack',
      sizeQuantity: 40_000,
      sizeUnitId: 'kg',
    })
    expect(quantityCells()).toEqual(['2', 'pack'])
    expect(selectedCell().textContent).toBe('pack')

    await user.keyboard('h{Backspace}{Tab}')
    expect(quantityCells()).toEqual(['', ''])
    expect(stored.rows![0]).toMatchObject({ amount: -30_000, sizeQuantity: null })
  })

  it('leaves the amount as it is when the quantity changes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x1.21 kg *9.62{Enter}')
    await prefix(user, '2')

    await user.keyboard('l2{Enter}')
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { quantity: 2000 })
    expect(quantityCells()).toEqual(['2', 'kg'])
    expect(amountCell().textContent).toBe('−11.64 TMT')
  })

  it('shows the size in its own cell, where it is changed and removed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x2 pack (3 kg) 300{Enter}')
    const cells = within(within(grid()).getAllByRole('row')[1]!).getAllByRole('gridcell')
    expect(cells.slice(1, 4).map(({ textContent }) => textContent)).toEqual(['2', 'pack', '3 kg'])
    await prefix(user, '2')

    await user.keyboard('lll{Enter}{Control>}a{/Control}5 kg{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      sizeQuantity: 5000,
      sizeUnitId: 'kg',
    })

    await user.keyboard('{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      sizeQuantity: null,
      sizeUnitId: null,
    })
  })

  it('shows the size on a line of an open receipt too', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato x2 pack (3 kg) 300{Enter}')
    await waitFor(() => expect(receiptLines()).toHaveLength(1))
    const cells = within(receiptLines()[0]!).getAllByRole('gridcell')
    expect(cells.slice(1, 4).map(({ textContent }) => textContent)).toEqual(['2', 'pack', '3 kg'])
  })

  it('takes no size on a row whose unit is a measure, and says why', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x1.21 kg 11.64{Enter}')
    await prefix(user, '2')

    await user.keyboard('lll{Enter}2 kg{Enter}')
    expect(changeTransaction).not.toHaveBeenCalled()
    expect(screen.getByText('Not kept: only a counted unit has a size')).toBeTruthy()
  })

  it('works out the amount from a price per unit typed after it, in place of a refused amount', async () => {
    const user = await gridWithQuantity()
    await retype(user, 'llll', '0')
    expect(amountCell().textContent).toBe('0')

    await retype(user, 'hhh', '2 kg *9')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ quantity: 2000, unitId: 'kg', amount: 1800 }),
    )
    expect(amountCell().textContent).toBe('−18.00 TMT')
  })

  it('keeps a unit out of a row with no quantity, and makes no unit for it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20{Enter}')
    await prefix(user, '2')

    await user.keyboard('ll{Enter}bag{Tab}')
    expect(addUnit).not.toHaveBeenCalled()
    expect(changeTransaction).not.toHaveBeenCalled()
    expect(quantityCells()).toEqual(['', 'bag'])
    expect(screen.getByTitle('needs a quantity on the row first')).toBeTruthy()

    // The whole text sets the unit too, so what that refused goes.
    await user.keyboard('hh{Enter}2 kg{Enter}')
    expect(quantityCells()).toEqual(['2', 'kg'])
  })

  it('makes the unit that "Create unit …" offers in the Unit cell and in the size', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x2 300{Enter}')
    await prefix(user, '2')

    await user.keyboard('ll{Enter}{Control>}a{/Control}bag')
    expect(options()).toEqual(['Create unit “bag”'])
    await user.keyboard('{Tab}hh{Enter}{Control>}a{/Control}2 bag (40 item{Tab}')

    expect(addUnit.mock.calls).toEqual([['bag'], ['item']])
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      quantity: 2000,
      unitId: 'new-bag',
      sizeQuantity: 40_000,
      sizeUnitId: 'new-item',
    })
    expect(quantityCells()).toEqual(['2', 'bag'])
  })

  it('takes a unit typed before the screen shows the quantity', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 300{Enter}')
    await prefix(user, '2')
    const writing = Promise.withResolvers<object>()
    changeTransaction.mockReturnValueOnce(writing.promise)

    await user.keyboard('l2{Tab}{Enter}pack{Tab}')
    expect(changeTransaction).toHaveBeenCalledTimes(1)
    writing.resolve({})

    await waitFor(() =>
      expect(changeTransaction).toHaveBeenLastCalledWith('t1', { unitId: 'unit-pack' }),
    )
  })

  it('is saved with an empty row filled field by field', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')

    await user.keyboard('l{Enter}2 pack (3 kg){Tab}ll300{Enter}')

    expect(addTransaction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        amount: 30_000,
        quantity: 2000,
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      }),
    )
  })

  it('is empty in a repeated row, which keeps the unit and the size, and drops them if it stays empty', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x2 pack (3 kg) 300{Enter}')
    await user.keyboard('{Alt>}a{/Alt}')
    expect(hasFocus(screen.getByLabelText('Edit qty'))).toBe(true)
    await user.keyboard('4{Tab}ll500{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: 50_000,
        quantity: 4000,
        unitId: 'unit-pack',
        sizeQuantity: 3000,
        sizeUnitId: 'kg',
      }),
    )

    await user.keyboard('{Alt>}a{/Alt}')
    await user.keyboard('{Tab}ll20{Enter}')
    expect(addTransaction).toHaveBeenCalledTimes(3)
    expect(addTransaction.mock.lastCall![0]).not.toHaveProperty('unitId')
  })

  it('is fixed in the details, written in one piece', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato x2 pack (3 kg) 300{Enter}')
    await user.click(screen.getByRole('button', { name: /Potato 2 pack/ }))
    await prefix(user, '2')

    await user.keyboard('jjj{Enter}')
    const input = screen.getByLabelText('Edit quantity')
    expect(input).toHaveProperty('value', '2 pack (3 kg)')
    await user.keyboard('{Control>}a{/Control}1.21 kg{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      quantity: 1210,
      unitId: 'kg',
      sizeQuantity: null,
      sizeUnitId: null,
    })
    expect(current().textContent).toBe('1.21 kg')

    await user.keyboard('{Enter}{Control>}a{/Control}2 bag{Enter}')
    expect(current().textContent).toBe('2 bag · no unit')
  })
})

/** The Qty and Unit cells of the first row. */
const quantityCells = () =>
  within(within(grid()).getAllByRole('row')[1]!)
    .getAllByRole('gridcell')
    .slice(1, 3)
    .map(({ textContent }) => textContent)

const twoPacks = { itemId: 'potato', quantity: 2000, unitId: 'unit-pack' }
const amountField = () => screen.getByRole('textbox', { name: 'Edit amount' })
async function editAmount() {
  useEntered.setState({
    ids: ['e'],
    empty: { e: { ...twoPacks, amount: null, categoryId: null, note: '' } },
  })
  const user = userEvent.setup()
  render(<TransactionsPage />)
  act(() => within(grid()).getAllByRole('gridcell')[2]!.focus())
  await user.keyboard('ll{Enter}')
  return user
}

describe('the last price of a row', () => {
  const potatoPacks = {
    itemId: 'potato',
    productId: null,
    amount: -30_000,
    currency: 'TMT',
    quantity: 2000,
    unitId: 'unit-pack',
    sizeQuantity: null,
    sizeUnitId: null,
    shopId: 'ak-gaya',
    date: '2026-12-12',
    createdAt: '2026-12-12T10:00:00.000Z',
  }
  beforeEach(() => {
    stored.purchases = [potatoPacks]
  })

  it('is nowhere in the grid of a saved row, and is compared with in the details', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -33_000, { ...twoPacks, categoryId: 'taxi' })]
    useEntered.setState({ ids: ['a'] })
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.click(within(grid()).getAllByRole('gridcell')[0]!)
    expect(screen.queryByText(/150\.00/)).toBeNull()

    await choose(user, /Potato/)
    expect(valueOf('Last price').textContent).toContain('150.00/pack ▲ 10 %, Ak gaya, 12 Dec')
  })

  it('has only the link to the prices in the details with nothing to compare', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -33_000, { ...twoPacks, unitId: 'kg' })]
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Potato/)
    expect(valueOf('Last price').textContent.trim()).toBe('Price history')
  })

  describe('an empty amount', () => {
    it('offers the proposed amount, which Tab takes', async () => {
      const user = await editAmount()
      expect(
        within(screen.getByRole('listbox', { name: 'Suggestions' })).getByRole('option')
          .textContent,
      ).toContain('300.00')
      await user.keyboard('{Tab}')
      await waitFor(() =>
        expect(addTransaction).toHaveBeenCalledWith(
          expect.objectContaining({ itemId: 'potato', amount: 30_000, quantity: 2000 }),
        ),
      )
    })

    it.each(['{Enter}', '{Shift>}{Tab}{/Shift}', '{Escape}{Escape}'])(
      'saves nothing untaken with %s',
      async (keys) => {
        const user = await editAmount()
        await user.keyboard(keys)
        expect(screen.queryByRole('textbox', { name: 'Edit amount' })).toBeNull()
        expect(addTransaction).not.toHaveBeenCalled()
      },
    )

    it('is taken with an arrow and Enter', async () => {
      const user = await editAmount()
      await user.keyboard('{ArrowDown}{Enter}')
      expect(amountField()).toHaveProperty('value', '300.00')
      await user.keyboard('{Enter}')
      await waitFor(() =>
        expect(addTransaction).toHaveBeenCalledWith(expect.objectContaining({ amount: 30_000 })),
      )
    })

    it('offers nothing more once an amount is typed', async () => {
      const user = await editAmount()
      await user.keyboard('25')
      expect(screen.queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
      expect(amountField()).toHaveProperty('value', '25')
    })
  })
})

describe('several lines', () => {
  it('are saved when pasted, in their order, and the unreadable one stays', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(
      '/taxi 1\r\n/taxi 2\r\n\r\n/taxi 3\r\n/mango 4\r\n/taxi 5\r\n/taxi 6\r\n/taxi 7\r\n/taxi 8\r\n/taxi 9\r\n/taxi 10\r\n',
    )

    expect(savedAmounts()).toEqual([100, 200, 300, 500, 600, 700, 800, 900, 1000])
    expect(within(grid()).getAllByText('Taxi')).toHaveLength(9)
    expect(textarea().value).toBe('/mango 4')
    expect(stored.settings['quick-line-text']).toBe('/mango 4')
    expect(statusText()).toBe('/mango: no category · 9 saved, 1 left')
  })

  it('create the new names of pasted lines, and count them', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('1 mango', '2 Mango @ali', '3 plum #new', '4 /nowhere kiwi'))

    expect(textarea().value).toBe('4 /nowhere kiwi')
    expect(statusText()).toBe(
      '/nowhere: no category · 3 saved, 1 left, 2 new items, 1 new person, 1 new tag',
    )
  })

  it('leave no blank line behind when the only one is unreadable', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste('/mango 4\n')

    expect(textarea().value).toBe('/mango 4')
    expect(statusText()).toBe('/mango: no category · Nothing saved')
  })

  it('say before Enter which of them will stay, and those are the ones left', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    const newLine = '{Shift>}{Enter}{/Shift}'

    await user.type(quickLine(), `/taxi 1${newLine}/mango 2${newLine}/taxi${newLine}/taxi 4`)

    expect(statusText()).toBe('Enter saves 2 lines · lines 2 and 3 will stay')
    await user.keyboard('{Enter}')
    expect(savedAmounts()).toEqual([100, 400])
    expect(textarea().value).toBe(joined('/mango 2', '/taxi'))
    // Enter selected the piece that cannot be read.
    await user.keyboard('/taxi')
    expect(statusText()).toBe('Enter saves 1 line · line 2 will stay')
  })

  it('are all marked when an entering leaves them, also the one that gets the cursor', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    const newLine = '{Shift>}{Enter}{/Shift}'

    await user.type(quickLine(), `/taxi${newLine}/taxi 1${newLine}/taxi`)
    expect(screen.getAllByText('!')).toHaveLength(1)
    await user.keyboard('{Enter}')

    expect(textarea().value).toBe(joined('/taxi', '/taxi'))
    expect(screen.getAllByText('!')).toHaveLength(2)
    // Once it is typed in, the line with the cursor is one being typed again.
    await user.keyboard(' ')
    expect(screen.getAllByText('!')).toHaveLength(1)
  })

  it('say how many were saved when none is left', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('1', '2'))

    expect(textarea().value).toBe('')
    expect(statusText()).toBe('2 saved')
    await user.type(quickLine(), '3')
    expect(statusText()).toContain('Enter saves · Shift+Enter a new line')
  })

  it('are only inserted when the pasted text has no line break', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi ')
    await user.paste('20')

    expect(textarea().value).toBe('/taxi 20')
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('take the text already typed as the start of the first one', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi {ArrowLeft}')
    await user.paste(joined('20', '30'))

    expect(addTransaction).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ amount: 2000, categoryId: 'taxi' }),
    )
    expect(savedAmounts()).toEqual([2000, 3000])
  })

  it('start on a new line after the lines left from before', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('/mango 1', '/taxi 2', '/plum 3'))
    await user.paste(joined('/taxi 4', '/taxi 5'))
    expect(savedAmounts()).toEqual([200, 400, 500])
    expect(textarea().value).toBe(joined('/mango 1', '/plum 3'))
  })

  it.each([
    ['pasted', async (user: ReturnType<typeof userEvent.setup>) => user.paste('/mango 1\n')],
    ['typed', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('/mango 1{Enter}')],
  ])('start on a new line after the one left when it was %s', async (_, enterOne) => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await enterOne(user)
    await user.paste(joined('/taxi 4', '/taxi 5'))
    expect(savedAmounts()).toEqual([400, 500])
    expect(textarea().value).toBe('/mango 1')
  })

  it('go on from the one line left once it is edited', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/mango 1{Enter}')
    await user.keyboard('{Control>}a{/Control}/taxi ')
    await user.paste(joined('4', '5'))
    expect(savedAmounts()).toEqual([400, 500])
    expect(textarea().value).toBe('')
  })

  it('replace the selected text when pasted', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/mango')
    textarea().select()
    await user.paste(joined('20', '30'))

    expect(savedAmounts()).toEqual([2000, 3000])
  })

  it('are all entered on Enter, and one that saving refuses stays too', async () => {
    stored.settings = { 'quick-line-text': joined('/taxi 1', '2 $card', '/mango 3 ') }
    const add = addTransaction.getMockImplementation()!
    addTransaction.mockImplementation((draft: { walletId: string }) =>
      draft.walletId === 'card'
        ? Promise.reject(new IntegrityError('No USD rate on 18 Dec'))
        : (add(draft) as unknown),
    )
    const user = userEvent.setup()
    render(<TransactionsPage />)
    expect(textarea().value).toBe(joined('/taxi 1', '2 $card', '/mango 3 '))

    await user.click(quickLine())
    await user.keyboard('{Enter}')

    expect(textarea().value).toBe(joined('2 $card', '/mango 3 '))
    expect(statusText()).toBe('1 saved, 2 left: No USD rate on 18 Dec')
  })

  it('select the piece of the first one that stayed, which "Reads as" follows', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('/taxi 5', '20 /nosuch', '/groceries 4'))

    expect(savedAmounts()).toEqual([500])
    expect(textarea().value).toBe(joined('20 /nosuch', '/groceries 4'))
    expect([textarea().selectionStart, textarea().selectionEnd]).toEqual([3, 10])
    expect(box().getByText('Amount').nextSibling?.textContent).toContain('20.00')
  })

  it('are read and suggested for the line with the cursor, first the first one left', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    await user.paste(joined('1 /nope mango', '2', '7 /nope @w'))

    expect([textarea().selectionStart, textarea().selectionEnd]).toEqual([2, '1 /nope'.length])
    expect(box().getByText('Amount').nextSibling?.textContent).toContain('1.00')
    expect(options()).toEqual(['Create item “mango”', 'Create product “mango” of …'])

    putCursorAt(joined('1 /nope mango', '7 /nope @w').length)
    expect(box().getByText('Amount').nextSibling?.textContent).toContain('7.00')
    expect(options()).toEqual(['Wife', 'Create “w”'])
  })

  it('change only at the line with the cursor when a suggestion is taken', async () => {
    stored.settings = { 'quick-line-text': joined('5 br', '7 @w') }
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    putCursorAt(4)
    expect(options()).toEqual(['Bread', 'Create item “br”', 'Create product “br” of …'])
    await user.keyboard('{Tab}')

    expect(textarea().value).toBe(joined('5 Bread ', '7 @w'))
    expect(textarea().selectionStart).toBe('5 Bread '.length)
    await user.keyboard('6')
    expect(textarea().value).toBe(joined('5 Bread 6', '7 @w'))
  })

  it('keep what is typed in the middle while "Create …" is still being made', async () => {
    stored.settings = { 'quick-line-text': joined('5 @ali', '7 @w') }
    let created!: () => void
    addPerson.mockImplementation(
      (name: string) =>
        new Promise((resolve) => {
          created = () => resolve({ id: `new-${name}`, name })
        }),
    )
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    putCursorAt(6)
    await user.keyboard('{Tab} @bo')
    await act(async () => {
      created()
      await Promise.resolve()
    })

    expect(textarea().value).toBe(joined('5 @ali @bo', '7 @w'))
  })

  it('go one at a time on Esc, the one with the cursor', async () => {
    stored.settings = { 'quick-line-text': joined('1 mango', '2 mango', '3 mango') }
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.click(quickLine())
    putCursorAt(10)
    await user.keyboard('{Escape}{Escape}')

    expect(textarea().value).toBe(joined('1 mango', '3 mango'))
  })

  it('are entered once when Enter is pressed again while they are being saved', async () => {
    let finish!: () => void
    addTransaction.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ id: 't1' })
        }),
    )
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}{Enter}')
    expect(addTransaction).toHaveBeenCalledTimes(1)
    await act(async () => {
      finish()
      await Promise.resolve()
    })
    expect(textarea().value).toBe('')
  })
})

const examplesLink = () => screen.queryByRole('button', { name: 'Examples' })

describe('the example lines', () => {
  it('open and close from "Examples", six lines with a person and a tag', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    expect(examples()).toBeNull()

    await user.click(examplesLink()!)

    expect(examplesLink()!.getAttribute('aria-expanded')).toBe('true')
    expect(within(examples()!).getAllByRole('listitem')).toHaveLength(6)
    expect(within(examples()!).getByText('potato 11.64')).toBeTruthy()
    expect(within(examples()!).getByText('@wife chocolate 20')).toBeTruthy()
    expect(within(examples()!).getByText('#home-ag paint 85')).toBeTruthy()

    await user.click(examplesLink()!)
    expect(examples()).toBeNull()
  })

  it('open and close with prefix h from the quick line, which keeps the keyboard', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(quickLine())

    await user.keyboard('{Control>}b{/Control}h')
    expect(examples()).toBeTruthy()
    expect(quickLine().matches(':focus')).toBe(true)

    await user.keyboard('{Control>}b{/Control}h')
    expect(examples()).toBeNull()
  })

  it('go away once something is typed, and stay closed once it is deleted', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.click(examplesLink()!)

    await user.type(quickLine(), '2')
    expect(examples()).toBeNull()
    expect(examplesLink()).toBeNull()

    await user.keyboard('{Backspace}')
    expect(examplesLink()).toBeTruthy()
    expect(examples()).toBeNull()
  })

  it('are not offered once a line is entered', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '20{Enter}')

    expect(examplesLink()).toBeNull()
  })
})

describe('Shift+Enter', () => {
  it('breaks the line at the cursor and saves nothing, and Enter then saves every line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '1{Shift>}{Enter}{/Shift}2')

    expect(textarea().value).toBe(joined('1', '2'))
    expect(addTransaction).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(savedAmounts()).toEqual([100, 200])
  })

  it('takes nothing from the open suggestions', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '20 @w')
    expect(options()).toEqual(['Wife', 'Create “w”'])

    await user.keyboard('{Shift>}{Enter}{/Shift}')

    expect(textarea().value).toBe(joined('20 @w', ''))
    expect(addPerson).not.toHaveBeenCalled()
    expect(addTransaction).not.toHaveBeenCalled()
    expect(suggestions()).toBeNull()
  })
})

const grid = () => screen.getByRole('grid', { name: 'Just entered' })
const colorOf = (cellName: string) =>
  within(grid()).getByRole('gridcell', { name: cellName }).className
const selectedCell = () => within(grid()).getByRole('gridcell', { selected: true })
const selectedRow = () =>
  within(grid())
    .getAllByRole('row')
    .find((row) => within(row).queryByRole('gridcell', { selected: true }))!
const inGrid = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.dataset.inGrid)
    .map((button) => button.id)
const focusedButton = () =>
  screen.getAllByRole('button').find((button) => button.matches(':focus'))?.id
const undoNow = () => useUndoStore.getState().message!

/** Two lines, a taxi for 20 and a salary of 9,000, just entered by the quick line. */
async function enterTwo(user: ReturnType<typeof userEvent.setup>) {
  await user.type(quickLine(), '/taxi 20{Enter}/salary 9000{Enter}')
}

const titles = () =>
  within(grid())
    .getAllByRole('columnheader')
    .map(({ textContent }) => textContent)

const cellUnder = (title: string) =>
  within(grid()).getAllByRole('gridcell')[titles().indexOf(title)]!

const moreCell = () => within(grid()).getAllByRole('gridcell').at(-1)!

describe('a narrow grid', () => {
  // happy-dom has no layout, so the test says how wide the grid is.
  let resize: (width: number) => void
  beforeEach(() => {
    let width = 1200
    const measured = new Set<() => void>()
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly measure: () => void) {}
        observe() {
          measured.add(this.measure)
        }
        disconnect() {
          measured.delete(this.measure)
        }
      },
    )
    resize = (to) => {
      width = to
      act(() => {
        for (const measure of measured) {
          measure()
        }
      })
    }
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('folds Event and Note into More, and unfolds them when there is room again', () => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { eventId: 'ramadan', note: 'to school' }),
    ]
    useEntered.setState({ ids: ['a'] })
    render(<TransactionsPage />)
    expect(titles()).toEqual(expect.arrayContaining(['Event', 'Note', 'More']))

    resize(900)
    expect(titles()).not.toEqual(expect.arrayContaining(['Event']))
    expect(titles()).not.toEqual(expect.arrayContaining(['Note']))
    expect(within(grid()).getByText('^Ramadan_2026 ; to school')).toBeTruthy()

    resize(1200)
    expect(within(grid()).getByText('^Ramadan_2026')).toBeTruthy()
    expect(within(grid()).getByText('to school')).toBeTruthy()
  })

  it('goes from Tags to More by key, where the event and the note are changed and cleared', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    resize(900)
    act(() => within(grid()).getAllByRole('gridcell')[7]!.focus())
    expect(selectedCell().textContent).toBe('')
    await user.keyboard('l{Enter}{Control>}a{/Control}^ram{Enter} ; home{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ eventId: 'ramadan', note: 'home' }),
    )
    expect(selectedCell().textContent).toBe('^Ramadan_2026 ; home')

    await user.keyboard('{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ eventId: null, note: '' }),
    )
  })

  it('keeps a note being typed when it folds, and goes on in More', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[9]!)
    await user.keyboard('{Enter}airport')
    resize(900)
    expect(await within(grid()).findByText('; airport')).toBeTruthy()
    expect(hasFocus(selectedCell())).toBe(true)
    expect(selectedCell().textContent).toBe('; airport')
  })

  it('loses what More refused once the details keep the note or event it holds, but only while folded', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'old' })]
    useEntered.setState({ ids: ['a'] })
    const user = userEvent.setup()
    render(<WithCommands />)
    async function refuseInMore() {
      await user.click(moreCell())
      await user.keyboard('{Enter}{Control>}a{/Control}was:x{Enter}')
      expect(moreCell().textContent).toBe('was:x')
    }
    async function changeNote(note: string) {
      await choose(user, /Taxi/)
      await user.click(valueOf('Note'))
      await user.keyboard('{Enter}{Control>}a{/Control}')
      await user.keyboard(note)
      await user.keyboard('{Enter}')
      await prefix(user, 'n')
    }

    await refuseInMore()
    await changeNote('new')
    expect(moreCell().textContent).toBe('was:x')

    resize(900)
    await changeNote('newer')
    expect(moreCell().textContent).toBe('; newer')

    await refuseInMore()
    await choose(user, /Taxi/)
    await user.click(valueOf('Event'))
    await user.keyboard('{Enter}^Renovation{Enter}')
    await prefix(user, 'n')
    expect(moreCell().textContent).toBe('^Renovation ; newer')
  })

  describe('while More is edited', () => {
    beforeEach(() => {
      stored.rows = [
        entry('a', '2026-12-18', 'cash', -2000, {
          categoryId: 'taxi',
          eventId: 'ramadan',
          note: 'to school',
        }),
      ]
      useEntered.setState({ ids: ['a'] })
    })

    it('keeps the event and the note that fold into it when nothing is typed', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.click(moreCell())
      await user.keyboard('{Enter}')
      resize(900)
      await user.keyboard('{Enter}')
      expect(changeTransaction).not.toHaveBeenCalled()
      expect(moreCell().textContent).toBe('^Ramadan_2026 ; to school')
    })

    it('changes only what was typed in the text of the wide grid', async () => {
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.click(moreCell())
      await user.keyboard('{Enter}?')
      resize(900)
      await user.keyboard('{Enter}')
      expect(changeTransaction).toHaveBeenCalledTimes(1)
      const [, change] = changeTransaction.mock.lastCall as [string, object]
      expect(change).toMatchObject({ toFinish: true })
      expect(change).not.toHaveProperty('eventId')
      expect(change).not.toHaveProperty('note')
    })

    it('is not refused when the grid gets room again and nothing is typed', async () => {
      resize(900)
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.click(moreCell())
      await user.keyboard('{Enter}')
      resize(1200)
      await user.keyboard('{Enter}')
      expect(changeTransaction).not.toHaveBeenCalled()
      expect(screen.queryByText(/^Not kept:/)).toBeNull()
      expect(moreCell().textContent).toBe('')
    })

    it('still reads the event and the note of a text of the narrow grid once there is room', async () => {
      resize(900)
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.click(moreCell())
      await user.keyboard('{Enter}{Control>}a{/Control}; home')
      resize(1200)
      await user.keyboard('{Enter}')
      expect(changeTransaction).toHaveBeenLastCalledWith(
        'a',
        expect.objectContaining({ eventId: null, note: 'home' }),
      )
    })

    it('keeps the note of a transfer that folds into it', async () => {
      stored.categories = [
        ...stored.categories,
        category('transfer', 'Transfer', { kind: null, icon: 'repeat', color: 'slate' }),
      ]
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.type(quickLine(), '$cash > $card 520 ; savings{Enter}')
      await user.click(moreCell())
      await user.keyboard('{Enter}')
      resize(900)
      await user.keyboard('{Enter}')
      expect(changeTransfer).not.toHaveBeenCalled()
      expect(moreCell().textContent).toBe('> $Card ; savings')
    })
  })

  describe('with no room for the tags, nor on a receipt for the people', () => {
    const filled = entry('a', '2026-12-18', 'cash', -2000, {
      categoryId: 'taxi',
      personIds: '["wife"]',
      tagIds: '["gift"]',
      eventId: 'ramadan',
      note: 'to school',
    })
    function openReceipt() {
      stored.openReceipt = {
        id: 'r1',
        date: '2026-12-18',
        walletId: 'cash',
        shopId: null,
        eventId: null,
        personIds: [],
        tagIds: [],
        note: '',
        printedTotal: null,
      }
      stored.rows = [{ ...filled, receiptId: 'r1', position: 1 } as typeof filled]
    }

    it('folds the tags at the next step, and the people only while a receipt is open', () => {
      stored.rows = [filled]
      useEntered.setState({ ids: ['a'] })
      render(<TransactionsPage />)
      resize(700)
      expect(titles().slice(-3)).toEqual(['Category', 'People', 'More'])
      expect(moreCell().textContent).toBe('#gift ^Ramadan_2026 ; to school')
      resize(500)
      expect(titles().slice(-3)).toEqual(['Category', 'People', 'More'])

      openReceipt()
      act(() => live.changed())
      expect(titles().slice(-2)).toEqual(['Category', 'More'])
      expect(moreCell().textContent).toBe('@Wife #gift ^Ramadan_2026 ; to school')
    })

    it('changes and removes the tags and the people in More', async () => {
      openReceipt()
      const user = userEvent.setup()
      render(<TransactionsPage />)
      resize(500)
      await user.click(moreCell())
      await user.keyboard('{Enter}{Control>}a{/Control}@my_son #home-ag{Enter}{Enter}')
      expect(changeTransaction).toHaveBeenLastCalledWith(
        'a',
        expect.objectContaining({ personIds: ['my-son'], tagIds: ['home-ag'], eventId: null }),
      )
      await user.keyboard('{Enter}{Backspace}{Enter}')
      expect(changeTransaction).toHaveBeenLastCalledWith(
        'a',
        expect.objectContaining({ personIds: [], tagIds: [] }),
      )
    })

    it.each([
      ['Tags', 700, ' #home-ag', { tagIds: ['gift', 'home-ag'] }, '@Wife'],
      ['People', 500, ' @my_son', { personIds: ['wife', 'my-son'] }, '@My_son @Wife'],
    ])(
      'keeps what is typed in %s when it folds, and goes on in More',
      async (title, width, typed, change, inRow) => {
        openReceipt()
        const user = userEvent.setup()
        render(<TransactionsPage />)
        await user.click(cellUnder(title))
        await user.keyboard('{Enter}{End}')
        await user.keyboard(typed)
        resize(width)
        await waitFor(() =>
          expect(changeTransaction).toHaveBeenLastCalledWith('a', expect.objectContaining(change)),
        )
        expect(selectedCell()).toBe(moreCell())
        expect(hasFocus(moreCell())).toBe(true)
        await waitFor(() => expect(selectedRow().textContent).toContain(inRow))
      },
    )

    it.each([
      [1200, 700],
      [900, 500],
      [700, 500],
      [500, 700],
      [500, 1200],
    ])(
      'keeps the names when the grid goes from %i to %i while More is edited',
      async (from, to) => {
        openReceipt()
        const user = userEvent.setup()
        render(<TransactionsPage />)
        resize(from)
        await user.click(moreCell())
        await user.keyboard('{Enter}')
        resize(to)
        await user.keyboard('{Enter}')
        expect(changeTransaction).not.toHaveBeenCalled()

        resize(from)
        await user.click(moreCell())
        await user.keyboard('{Enter}{Home}? ')
        resize(to)
        await user.keyboard('{Enter}')
        await waitFor(() => expect(changeTransaction).toHaveBeenCalledTimes(1))
        resize(500)
        expect(moreCell().textContent).toBe('@Wife #gift ^Ramadan_2026 ? ; to school')
        expect(screen.queryByText(/^Not kept/)).toBeNull()
      },
    )

    it.each([
      ['Tags', 700, '#home-ag', { tagIds: '["home-ag"]' }],
      ['People', 500, '@my_son', { personIds: '["my-son"]' }],
    ])(
      'loses what More refused once the %s cell, which has room again, is kept',
      async (title, width, typed, kept) => {
        openReceipt()
        const user = userEvent.setup()
        render(<TransactionsPage />)
        resize(width)
        await user.click(moreCell())
        await user.keyboard('{Enter}{Home}was:x {Enter}')
        expect(moreCell().textContent).toContain('was:x')

        resize(1200)
        await user.click(cellUnder(title))
        await user.keyboard('{Enter}{Control>}a{/Control}')
        await user.keyboard(typed)
        await user.keyboard('{Enter}{Enter}')
        await waitFor(() => expect(stored.rows![0]).toMatchObject(kept))
        expect(moreCell().textContent).toBe('')
        expect(within(grid()).getByText('to school')).toBeTruthy()
      },
    )

    it('loses what More of a transfer refused once its Tags cell is kept', async () => {
      stored.categories = [
        ...stored.categories,
        category('transfer', 'Transfer', { kind: null, icon: 'repeat', color: 'slate' }),
      ]
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.type(quickLine(), '$cash > $card 520 #gift{Enter}')
      resize(700)
      await user.click(moreCell())
      await user.keyboard('{Enter}{End} fee:x{Enter}')
      expect(moreCell().textContent).toBe('> $Card #gift fee:x')

      resize(1200)
      await user.click(within(grid()).getByText('#gift'))
      await user.keyboard('{Enter}{Control>}a{/Control}#home-ag{Enter}{Enter}')
      await waitFor(() => expect(moreCell().textContent).toBe('> $Card'))
    })

    it('loses the tags More refused once the details keep others', async () => {
      stored.rows = [filled]
      useEntered.setState({ ids: ['a'] })
      const user = userEvent.setup()
      render(<WithCommands />)
      resize(700)
      await user.click(moreCell())
      await user.keyboard('{Enter}{Control>}a{/Control}#gift was:x{Enter}')
      expect(moreCell().textContent).toBe('#gift was:x')
      await choose(user, /Taxi/)
      await user.click(valueOf('Tags'))
      await user.keyboard('{Enter}{Control>}a{/Control}#home-ag{Enter}{Enter}')
      await prefix(user, 'n')
      expect(moreCell().textContent).toBe('#home-ag ^Ramadan_2026 ; to school')
    })
  })

  it('leaves the cursor in the quick line when it folds', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[9]!)
    await user.click(quickLine())
    resize(900)
    expect(hasFocus(quickLine())).toBe(true)
  })
})

describe('the grid', () => {
  it('has these columns, and a last one with no title for the marks', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    expect(titles()).toEqual([
      'Item',
      'Qty',
      'Unit',
      'Size',
      'Amount',
      'Category',
      'People',
      'Tags',
      'Event',
      'Note',
      'More',
    ])
    const [head] = within(grid()).getAllByRole('row')
    expect(within(head!).getByRole('cell').textContent).toBe('')
  })

  it('shows the wallet of a row in More only when it is not the one in use, and moves the row there', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}/taxi 30 $card{Enter}')
    expect(
      within(grid())
        .getAllByText(/\$/)
        .map(({ textContent }) => textContent),
    ).toEqual(['$Card'])

    await user.click(moreCell())
    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't2',
      expect.objectContaining({ walletId: 'cash' }),
    )
    expect(moreCell().textContent).toBe('')

    await user.keyboard('{Enter}$ca')
    expect(options()).toEqual(['Cash', 'Card'])
    await user.keyboard('rd{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't2',
      expect.objectContaining({ walletId: 'card' }),
    )
    expect(moreCell().textContent).toBe('$Card')
  })

  it('leaves a row in its wallet when what More refused is fixed after another wallet is in use', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.click(moreCell())
    await user.keyboard('{Enter}was:x{Enter}')
    act(() => void saveSetting('add-pane-wallet', 'card'))

    await user.keyboard('{Enter}{Control>}a{/Control}was:25{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.not.objectContaining({ walletId: expect.anything() as unknown }),
    )
    expect(moreCell().textContent).toBe('$Cash was:25.00')
  })

  it.each([
    ['/taxi 20', '{Enter}', ''],
    ['/taxi 20', '?{Enter}', '?'],
    ['/debt @ali -500', '{Enter}', ''],
    ['/debt @ali -500', 'orig:10usd{Enter}', 'orig:10.00usd'],
  ])(
    'leaves %s in its wallet when another is chosen above the list while More is edited, and %s ends it',
    async (line, typed, more) => {
      stored.people = [...stored.people, { id: 'ali', name: 'ali' }]
      stored.categories = [...stored.categories, category('debt', 'Debt')]
      const user = userEvent.setup()
      render(<WithCommands />)
      await user.type(quickLine(), line)
      await user.keyboard('{Enter}')
      await user.click(moreCell())
      await user.keyboard('{Enter}')
      await pick(user, wallets(), /Card/)
      await user.click(screen.getByRole('textbox', { name: 'Edit more' }))
      await user.keyboard(typed)
      expect(changeTransaction.mock.calls.flat()).not.toContainEqual(
        expect.objectContaining({ walletId: expect.anything() as unknown }),
      )
      expect(moreCell().textContent).toBe(['$Cash', more].filter(Boolean).join(' '))
    },
  )

  it('puts a row in the wallet in use when its wallet went with a refused text, which is then cleared', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20 $card{Enter}')
    await user.click(moreCell())
    await user.keyboard('{Enter}{Control>}a{/Control}zzz{Enter}')
    await user.keyboard('{Enter}{Control>}a{/Control}yyy{Enter}')
    expect(moreCell().textContent).toBe('yyy')

    await user.keyboard('{Enter}{Control>}a{/Control}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ walletId: 'cash' }),
    )
    expect(moreCell().textContent).toBe('')
  })

  it('keeps a wallet and its rate typed together in More of a row that is not saved', async () => {
    stored.wallets = [...stored.wallets, wallet('usd', 'Dollars', 10_000, { currency: 'USD' })]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}llllllllll{Enter}$dollars rate:19.5{Enter}')
    expect(moreCell().textContent).toBe('$Dollars rate:19.5')
    await user.keyboard('hhhhhh5{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ walletId: 'usd', amount: 500, rate: 19.5 }),
    )
  })

  it('has a row that is not saved go on in the wallet in use after a word is typed in More', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}llllllllll{Enter}?{Enter}')
    act(() => void saveSetting('add-pane-wallet', 'card'))
    await user.keyboard('hhhhhh5{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ walletId: 'card', toFinish: true }),
    )
  })

  it('moves one cell with the arrows and h j k l, and the list follows the row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jlllll')
    expect(selectedCell().textContent).toContain('Salary')
    await user.keyboard('k')
    expect(selectedCell().textContent).toContain('Taxi')
    expect(inGrid()).toEqual(['transaction-t1'])
    await user.keyboard('{ArrowRight}h{ArrowLeft}')
    expect(selectedCell().textContent).toContain('20.00')
    await user.keyboard('{ArrowLeft>5/}')
    expect(selectedCell().textContent).toBe('')
  })

  it('does nothing with other letters', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jxtn')
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    expect(selectedRow().textContent).toContain('9,000.00')
  })

  it('types nothing into a cell being edited when the prefix and a key follow', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('lllll{Enter}')
    await user.keyboard('{Control>}b{/Control}z')
    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'Taxi')
  })

  it('edits a cell with Enter, keeps it, saves it and selects the same field one row down', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('lllll{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'Taxi')
    await user.keyboard('sal')
    expect(screen.getByRole('listbox', { name: 'Suggestions' })).toBeTruthy()
    // The first Enter completes the name, as in the quick line, and the second keeps it.
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'Salary')
    await user.keyboard('{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t1', { categoryId: 'salary' })
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    expect(selectedRow().textContent).toContain('9,000.00')
    expect(selectedCell().matches(':focus')).toBe(true)
    // The list and the grid agree about the stored change.
    const first = within(grid()).getAllByRole('row')[1]!
    expect(first.textContent).toContain('Salary')
  })

  it('edits with i, and retypes with a digit or Backspace, as a number of the wallet’s currency', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('llll')
    await user.keyboard('7.5{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { amount: 750 })

    await user.keyboard('{ArrowUp}i')
    expect(screen.getByRole('textbox', { name: 'Edit amount' })).toHaveProperty('value', '7.50')
    await user.keyboard('{Escape}')
    await user.keyboard('{Backspace}')
    expect(screen.getByRole('textbox', { name: 'Edit amount' })).toHaveProperty('value', '')
    await user.keyboard('12+3{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { amount: 1500 })
  })

  it('keeps nothing and selects the cell again when editing is cancelled with Esc, or the text is unchanged', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('llll{Enter}99{Escape}')
    expect(selectedCell().textContent).toContain('20.00')
    await user.keyboard('{Enter}{Enter}')

    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('selects the next field with Tab', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('llll{Enter}5{Tab}')

    expect(changeTransaction).toHaveBeenCalledWith('t1', { amount: 500 })
    expect(selectedRow().textContent).toContain('Taxi')
    expect(within(selectedCell()).getByText('Taxi')).toBeTruthy()
  })

  it('takes "Create …" for an item, makes the item and puts it on the row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('{Enter}mango{Tab}')

    expect(changeTransaction).toHaveBeenCalledWith('t1', {
      itemId: 'new:item:mango',
      newNames: [newName('item', 'mango')],
    })
    expect(within(grid()).getByText('mango')).toBeTruthy()
  })

  it('creates an unknown item with Enter, keeps it in the row and says so', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('{Enter}Mango{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t1', {
      itemId: 'new:item:mango',
      newNames: [newName('item', 'Mango')],
    })
    expect(within(grid()).getByText('Mango')).toBeTruthy()
    expect(useUndoStore.getState().message?.text).toBe('New item Mango')
  })

  it('creates an item typed in a new row that has no amount yet', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    // With no row to repeat, the new row starts empty, on its item.
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('{Enter}Mango{Enter}')
    expect(within(grid()).getByText('Mango')).toBeTruthy()
    expect(useUndoStore.getState().message?.text).toBe('New item Mango')

    await user.keyboard('llll5{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ itemId: 'new-Mango', amount: 500 }),
    )
  })

  it('takes the item that the suggestions highlight with Enter, and creates nothing', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('{Enter}pota{Enter}{Enter}')

    expect(changeTransaction).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ newNames: expect.anything() as unknown }),
    )
    expect(within(grid()).queryByText('pota')).toBeNull()
  })

  it('keeps a value it cannot read in the cell, marked with its reason, and does not store it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('lllll{Enter}mango{Enter}')

    expect(changeTransaction).not.toHaveBeenCalled()
    // A row with no category has this title on its mark too.
    const marked = within(grid()).getByRole('gridcell', { name: 'mango' })
    expect(marked.getAttribute('title')).toBe('no category')
    expect(marked.getAttribute('aria-invalid')).toBe('true')
    const markedRow = within(grid())
      .getAllByRole('row')
      .find((row) => within(row).queryByRole('gridcell', { name: 'mango' }))!
    expect(within(markedRow).getByText('not kept')).toBeTruthy()
    // The cell can be fixed from what was typed.
    await user.keyboard('{ArrowUp}k')
    expect(screen.getByText('Not kept: no category')).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'mango')
  })

  it('shows the reason under the grid while the marked cell is selected', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('llll{Backspace}{Enter}')
    expect(screen.queryByText(/a saved amount cannot be cleared/, { selector: 'p' })).toBeNull()
    await user.keyboard('{ArrowUp}')

    expect(screen.getByText(/a saved amount cannot be cleared/, { selector: 'p' })).toBeTruthy()
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('does not keep what the database refuses, and marks it with the database’s words', async () => {
    changeTransaction.mockRejectedValue(new IntegrityError('No USD rate on 18 Dec'))
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('lllllll{ArrowRight}{ArrowRight}{Enter}$Card{Enter}')

    expect(screen.getByTitle('No USD rate on 18 Dec')).toBeTruthy()
    expect(within(grid()).getAllByText('not kept')).toHaveLength(1)
  })

  it('adds an empty row, marked "not saved", and saves it once it has an amount', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    await user.keyboard('{Alt>}r{/Alt}')

    expect(within(grid()).getAllByRole('row')).toHaveLength(3)
    expect(within(grid()).getByText('not saved')).toBeTruthy()
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedRow().textContent).toContain('not saved')
    await user.keyboard('llllllllll{Enter}$card{Enter}')
    expect(addTransaction).toHaveBeenCalledTimes(1)
    expect(within(grid()).getByText('not saved')).toBeTruthy()
    // The live query sees a new row after the write has finished, not with it.
    let showSaved: (() => void) | undefined
    addTransaction.mockImplementationOnce((draft: Parameters<typeof saved>[1]) => {
      const row = saved('t2', draft)
      showSaved = () => {
        stored.rows = [...stored.rows!, row]
        live.changed()
      }
      return Promise.resolve({ id: row.id })
    })

    await user.keyboard('hhhhhh5{Enter}')
    act(() => showSaved!())

    expect(addTransaction).toHaveBeenLastCalledWith({
      date: '2026-12-18',
      walletId: 'card',
      amount: 500,
      categoryId: null,
      itemId: null,
      personIds: [],
      tagIds: [],
      eventId: null,
      shopId: null,
      note: '',
      toFinish: false,
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
      rate: null,
    })
    expect(within(grid()).queryByText('not saved')).toBeNull()
    expect(useEntered.getState().ids).toEqual(['t1', 't2'])
    expect(useEntered.getState().empty).toEqual({})
    // The saved row takes the place of the empty one, and its cell keeps the keyboard.
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedRow().textContent).toContain('5.00')
  })

  it('keeps a row that is not saved when its wallet is deleted, for another one to be chosen', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}llllllllll{Enter}$card{Enter}')
    await user.keyboard('h{Enter}lunch{Enter}')
    // Deleted on the Wallets page.
    unmount()
    stored.wallets = [wallet('cash', 'Cash', 100_000)]

    render(<WithCommands />)

    expect(within(grid()).getByText('not saved')).toBeTruthy()
    expect(within(grid()).getByTitle('lunch')).toBeTruthy()
    await user.click(moreCell())
    await user.keyboard('{Enter}$cash{Enter}')
    await user.keyboard('hhhhhh5{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ walletId: 'cash', amount: 500, note: 'lunch' }),
    )
  })

  it('drops the rate typed for a wallet that is deleted, once a wallet of another currency is chosen', async () => {
    stored.wallets = [...stored.wallets, wallet('usd', 'Dollars', 10_000, { currency: 'USD' })]
    const user = userEvent.setup()
    const { unmount } = render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}lllllllll{Enter}$dollars rate:19.5{Enter}')
    unmount()
    stored.wallets = stored.wallets.slice(0, 2)

    render(<WithCommands />)
    await user.click(moreCell())
    await user.keyboard('{Enter}{Control>}a{/Control}$cash{Enter}hhhhhh5{Enter}')

    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ walletId: 'cash', rate: null }),
    )
  })

  it('deletes the selected row at once with prefix x and brings it back with prefix u, in the grid and the list', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await prefix(user, 'x')

    expect(deleteMany).toHaveBeenCalledWith(['t1'])
    expect(within(grid()).getAllByRole('row')).toHaveLength(2)
    expect(within(day('Today 18 December 2026')).getAllByRole('button')).toHaveLength(1)
    expect(undoNow().text).toBe('Transaction deleted.')
    expect(selectedRow().textContent).toContain('9,000.00')
    expect(useEntered.getState().ids).toEqual(['t2'])

    await prefix(user, 'u')

    expect(restoreMany).toHaveBeenCalledOnce()
    expect(useEntered.getState().ids).toEqual(['t1', 't2'])
    expect(within(grid()).getAllByRole('row')).toHaveLength(3)
    expect(within(day('Today 18 December 2026')).getAllByRole('button')).toHaveLength(2)
  })

  it('brings a deleted row back with the Undo button of the message, in its old place', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')
    await prefix(user, 'x')

    await act(() => undoNow().action!())

    expect(useEntered.getState().ids).toEqual(['t1', 't2'])
  })

  it('brings a deleted row back when the Undo button in the message is clicked', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')
    await prefix(user, 'x')

    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(restoreMany).toHaveBeenCalledOnce()
    expect(useEntered.getState().ids).toEqual(['t1', 't2'])
  })

  it('says why when a deleted row cannot come back, and leaves it deleted', async () => {
    restoreMany.mockRejectedValue(
      new IntegrityError('“Cash” is archived. Bring it back to use it.'),
    )
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await prefix(user, 'x')
    await prefix(user, 'u')

    expect(undoNow().text).toBe('Not undone. “Cash” is archived. Bring it back to use it.')
    expect(useEntered.getState().ids).toEqual(['t2'])
  })

  it('shows what is deleted with no message undone when the database refuses to delete', async () => {
    deleteMany.mockRejectedValue(new IntegrityError('The transaction no longer exists.'))
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await prefix(user, 'x')

    expect(undoNow()).toMatchObject({ text: 'The transaction no longer exists.' })
  })

  it('clears just entered with Alt+C and leaves the transactions saved and listed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await user.keyboard('{Alt>}c{/Alt}')

    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
    expect(within(day('Today 18 December 2026')).getAllByRole('button')).toHaveLength(2)
    expect(stored.rows).toHaveLength(2)
  })

  it('keeps what was just entered when the date changes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await user.keyboard('{Alt>}[[{/Alt}')

    expect(useEntered.getState().ids).toEqual(['t1', 't2'])
  })

  it('steps the date with Alt+[ and Alt+] while a cell is edited, and each press counts', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit item' })).toBeTruthy()
    await user.keyboard('{Alt>}[[[[{/Alt}')

    expect(stored.settings['add-pane-date']).toBe('2026-12-16')
    expect(screen.getByRole('textbox', { name: 'Edit item' })).toBeTruthy()
  })

  it('steps the date with the arrows and with Alt+[ and Alt+] while the calendar is open, which follows', async () => {
    // The calendar reads the real day, and names it "Today, …".
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 18, 12) })
    stored.settings = { 'add-pane-date': '2026-12-31' }
    const user = userEvent.setup()
    render(<WithCommands />)
    const onDay = (name: string) =>
      waitFor(() => expect(hasFocus(screen.getByRole('button', { name }))).toBe(true))

    await user.click(dateButton())
    await onDay('31 Dec 2026')
    await user.keyboard('{Alt>}]{/Alt}')
    expect(dateButton().textContent).toBe('Fri 1 Jan')
    expect(within(calendar()!).getByRole('status').textContent).toBe('January 2027')
    await onDay('1 Jan 2027')
    await user.keyboard('{Alt>}[[[[{/Alt}')
    expect(stored.settings['add-pane-date']).toBe('2026-12-30')
    await onDay('30 Dec 2026')

    await user.click(screen.getByRole('button', { name: 'Next day' }))
    expect(dateButton().textContent).toBe('Thu 31 Dec')
  })

  it('sets the date for all to the day picked in the calendar, which closes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.click(dateButton())
    await user.click(within(calendar()!).getByRole('button', { name: '9 Dec 2026' }))

    expect(stored.settings['add-pane-date']).toBe('2026-12-09')
    expect(calendar()).toBeNull()
    expect(hasFocus(dateButton())).toBe(true)
  })

  it('keeps a row that is not saved yet when the button clears the saved ones', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await user.keyboard('{Alt>}r{/Alt}')
    const clear = screen.getByRole('button', { name: /^Clear/ })
    expect(within(grid()).queryByRole('button', { name: /^Clear/ })).toBeNull()

    await user.click(clear)

    const rows = within(grid()).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.textContent).toContain('not saved')
    expect(screen.getByText('0 entered · 0.00 TMT out')).toBeTruthy()
    expect(stored.rows).toHaveLength(2)
  })

  it('keeps the month the list was browsed to when a line leaves just entered', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await user.click(screen.getByRole('button', { name: 'Last month' }))
    await user.keyboard('{Alt>}c{/Alt}')

    expect(screen.getByRole('button', { name: 'Last month' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })

  it('brings the list back to the month of the date when a line is entered', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.click(screen.getByRole('button', { name: 'Last month' }))
    await user.type(quickLine(), '/taxi 20{Enter}')

    expect(screen.getByRole('button', { name: 'This month' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
  })

  it('keeps the value being typed in a cell when Alt+R adds an empty row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[0]!)
    await user.keyboard('{Enter}{Control>}a{/Control}bread{Alt>}r{/Alt}')
    expect(changeTransaction).toHaveBeenCalledWith('t1', { itemId: 'bread' })
    expect(useEntered.getState().ids).toHaveLength(2)
    expect(selectedRow().textContent).toContain('not saved')
  })

  it('adds no empty row with Alt+R when the value being typed is refused, which stays in its cell', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[4]!)
    await user.keyboard('1x{Alt>}r{/Alt}')
    expect(selectedCell().textContent).toContain('1x')
    expect(screen.getByText(/^Not kept:/)).toBeTruthy()
    expect(useEntered.getState().ids).toEqual(['t1'])
  })

  it('leaves a category empty when its text is deleted and Enter is pressed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jlllll{Enter}{Control>}a{/Control}{Backspace}{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t2', { categoryId: null })
  })

  it('holds the finish mark, and the day when it is not the day of the add pane, in the More cell, and edits them as in the quick line', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jllllllllll')
    expect(selectedCell().textContent).toBe('')
    await user.keyboard('{Enter}date:12-17 ?{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t2', {
      date: '2026-12-17',
      toFinish: true,
      shopId: null,
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
    })
  })

  it('edits the People cell as the quick line writes @, and keeps the whole new set', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jllllll{Enter}@wife @my_son{Enter}')
    expect(changeTransaction).toHaveBeenCalledWith('t2', { personIds: ['wife', 'my-son'] })
    expect(grid().textContent).toContain('@My_son')

    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit people' })).toHaveProperty(
      'value',
      '@My_son @Wife',
    )
    await user.keyboard('@wife{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t2', { personIds: ['wife'] })
  })

  it('writes the People, Tags and Event cells each in its own colour', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '@wife #gift ^renovation /taxi 20{Enter}')

    expect(colorOf('@Wife')).toContain('text-(--color-cat-teal)')
    expect(colorOf('#gift')).toContain('text-(--color-cat-amber)')
    expect(colorOf('^Renovation')).toContain('text-(--color-cat-purple)')
  })

  it('clears the Tags cell when it is emptied, and sets the Event cell', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '#gift #home-ag /taxi 20{Enter}')

    await prefix(user, '2')
    await user.keyboard('lllllll')
    expect(selectedCell().textContent).toBe('#gift #home-ag')
    await user.keyboard('{Enter}{Backspace}{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { tagIds: [] })

    await user.keyboard('{Enter}^renovation{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { eventId: 'renovation' })
    await user.keyboard('h')
    expect(selectedCell().textContent).toBe('^Renovation')
    await user.keyboard('{Enter}{Backspace}{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { eventId: null })
  })

  it('does not keep another marker in a cell, and says which one goes there', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jllllll{Enter}@wife #gift{Enter}')

    expect(changeTransaction).not.toHaveBeenCalled()
    expect(screen.getByTitle('only @ people go here').textContent).toBe('@wife #gift')
  })

  it('creates an unknown tag of a Tags cell, and says so', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jlllllll{Enter}#Nothing{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('t2', {
      tagIds: ['new:tag:nothing'],
      newNames: [newName('tag', 'Nothing')],
    })
    expect(within(grid()).getByText('#Nothing')).toBeTruthy()
    expect(useUndoStore.getState().message?.text).toBe('New tag Nothing')
  })

  it('takes "Create …" for the name at the end of a People cell, makes the person and keeps the set', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jllllll{Enter}@wife @aunt_zara{Tab}')

    expect(changeTransaction).toHaveBeenCalledWith('t2', {
      personIds: ['wife', 'new:person:aunt zara'],
      newNames: [newName('person', 'aunt zara')],
    })
  })

  it('reads shop:Name in the More cell, and clears the shop with it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    await user.keyboard('jllllllllll{Enter}shop:ak_gaya{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t2', {
      toFinish: false,
      shopId: 'ak-gaya',
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
    })
    expect(grid().textContent).toContain('shop:Ak_gaya')

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t2', {
      toFinish: false,
      shopId: null,
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
    })
  })

  it('keeps was: from the quick line, shows it in the More cell, and clears it there', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 300 -10%{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 27_000, priceBeforeDiscount: 30_000 }),
    )
    expect(grid().textContent).toContain('was:300.00')

    await prefix(user, '2')
    await user.keyboard('llllllllll{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      toFinish: false,
      shopId: null,
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
    })
    expect(grid().textContent).not.toContain('was:')
  })

  it('keeps period: from the quick line, shows it in the More cell, and clears it there', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/salary 9000 period:2026-06..2026-11{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ periodStart: '2026-06', periodEnd: '2026-11' }),
    )
    expect(rowOf('Today 18 December 2026', /Salary/).textContent).toContain('Jun – Nov 2026')

    await prefix(user, '2')
    await user.keyboard('llllllllll')
    expect(selectedCell().textContent).toBe('period:2026-06..2026-11')
    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ periodStart: null, periodEnd: null }),
    )
    expect(selectedCell().textContent).toBe('')
  })

  it('saves an empty row with the period typed before its amount', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llllllllll{Enter}period:2026-10{Enter}')
    await user.keyboard('hhhhhh{Enter}20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 2000, periodStart: '2026-10', periodEnd: '2026-10' }),
    )
  })

  it('keeps orig: from the quick line, says it in Reads as and the day card, and changes and clears it in More', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 900 orig:50usd')
    const readsAs = screen.getByRole('region', { name: 'Reads as' })
    expect(within(readsAs).getByText('Original amount')).toBeTruthy()
    expect(within(readsAs).getByText('50.00 USD')).toBeTruthy()

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 90_000, originalAmount: 5000, originalCurrency: 'USD' }),
    )
    expect(rowOf('Today 18 December 2026', /orig 50\.00 USD/)).toBeTruthy()
    expect(grid().textContent).toContain('orig:50.00usd')

    await prefix(user, '2')
    await user.keyboard('llllllllll{Enter}{Backspace}orig:40eur{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ originalAmount: 4000, originalCurrency: 'EUR' }),
    )
    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ originalAmount: null, originalCurrency: null }),
    )
    expect(grid().textContent).not.toContain('orig:')
  })

  it('saves an empty row with the original amount typed before its amount', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llllllllll{Enter}orig:50usd{Enter}')
    await user.keyboard('hhhhhh{Enter}900{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 90_000, originalAmount: 5000, originalCurrency: 'USD' }),
    )
  })

  it('saves an empty row with the price before discount typed before its amount', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llllllllll{Enter}was:25{Enter}')
    expect(addTransaction).not.toHaveBeenCalled()
    await user.keyboard('hhhhhh{Enter}20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 2000, priceBeforeDiscount: 2500 }),
    )
  })

  it('has the help text for the keys of an empty quick line', () => {
    render(<WithCommands />)

    expect(
      screen.getByText(/^Enter saves a line · .*B 1 the list · .*B 2 just entered$/),
    ).toBeTruthy()
  })
})

/** The next new row is written when the test says, and shows later still, as a live query sees it. */
function holdSave() {
  const writing = Promise.withResolvers<void>()
  let row: ReturnType<typeof saved> | undefined
  addTransaction.mockImplementationOnce((draft: Parameters<typeof saved>[1]) => {
    row = saved('t1', draft)
    return writing.promise.then(() => ({ id: 't1' }))
  })
  return {
    finish: () => act(() => Promise.resolve(writing.resolve())),
    show: () =>
      act(() => {
        stored.rows = [...stored.rows!, row!]
        live.changed()
      }),
  }
}

/** An empty row whose amount was typed, so it is being saved. */
async function saveNewRow() {
  const user = userEvent.setup()
  render(<WithCommands />)
  const save = holdSave()
  await user.keyboard('{Alt>}r{/Alt}')
  await user.keyboard('llll5{Enter}')
  return { user, save }
}

describe('a new row of the grid while it is saved', () => {
  it('keeps a second cell in the same transaction when the screen does not show the saved row yet', async () => {
    const { user, save } = await saveNewRow()
    await save.finish()

    await user.keyboard('hhhh{Enter}potato{Tab}')
    save.show()

    expect(addTransaction).toHaveBeenCalledTimes(1)
    // A pick on a saved transaction leaves its category.
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { itemId: 'potato' })
    expect(useEntered.getState()).toMatchObject({ ids: ['t1'], empty: {} })
  })

  it('keeps a second cell typed while the row is still being written', async () => {
    const { user, save } = await saveNewRow()

    await user.keyboard('hhhh{Enter}potato{Tab}')
    await save.finish()
    save.show()

    expect(addTransaction).toHaveBeenCalledTimes(1)
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { itemId: 'potato' })
    expect(useEntered.getState()).toMatchObject({ ids: ['t1'], empty: {} })
  })

  it('keeps what is being typed in a second cell when the saved row takes the place of the new one', async () => {
    const { user, save } = await saveNewRow()

    await user.keyboard('lllll{Enter}for ')
    await save.finish()
    save.show()
    await user.keyboard('guests{Tab}')

    expect(addTransaction).toHaveBeenCalledTimes(1)
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { note: 'for guests' })
    expect(selectedRow().textContent).toContain('for guests')
    expect(selectedCell().matches(':focus')).toBe(true)
  })

  it('keeps a second cell that is still under way when the row is swapped', async () => {
    const { user, save } = await saveNewRow()
    await save.finish()
    const writing = Promise.withResolvers<object>()
    changeTransaction.mockReturnValueOnce(writing.promise)

    await user.keyboard('hhhh{Enter}potato{Tab}')
    save.show()
    await act(() => Promise.resolve(writing.resolve({})))

    expect(addTransaction).toHaveBeenCalledTimes(1)
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { itemId: 'potato' })
    expect(useEntered.getState()).toMatchObject({ ids: ['t1'], empty: {} })
  })

  it('keeps a second cell typed after another row was edited in between', async () => {
    const { user, save } = await saveNewRow()
    // It forgets which cell was kept last.
    await user.keyboard('{Alt>}r{/Alt}')

    await user.keyboard('k{Enter}potato{Tab}')
    await save.finish()
    save.show()

    expect(addTransaction).toHaveBeenCalledTimes(1)
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', { itemId: 'potato' })
  })

  // The stored rows of the test get the new row only when the screen shows it.
  const deletedNewRow = {
    transactions: [{ row: { id: 't1', receipt_id: null } }],
    transfers: [],
  }

  it('deletes the transaction of a row that is deleted while it is written', async () => {
    const { user, save } = await saveNewRow()
    deleteMany.mockResolvedValueOnce(deletedNewRow)

    await prefix(user, 'x')
    expect(deleteMany).not.toHaveBeenCalled()
    await save.finish()

    expect(deleteMany).toHaveBeenCalledExactlyOnceWith(['t1'])
    expect(undoNow().text).toBe('Transaction deleted.')
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })
  })

  it('deletes the transaction of a row that the screen does not show as saved yet, and undo brings it back', async () => {
    const { user, save } = await saveNewRow()
    await save.finish()
    deleteMany.mockResolvedValueOnce(deletedNewRow)
    restoreMany.mockResolvedValueOnce(undefined)

    await prefix(user, 'x')

    expect(deleteMany).toHaveBeenCalledExactlyOnceWith(['t1'])
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })

    await prefix(user, 'u')

    expect(restoreMany).toHaveBeenCalledOnce()
    expect(useEntered.getState().ids).toEqual(['t1'])
  })

  it('only drops a row whose saving is refused after it was deleted', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    const writing = Promise.withResolvers<{ id: string }>()
    addTransaction.mockReturnValueOnce(writing.promise)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llll5{Enter}')

    await prefix(user, 'x')
    await act(() => Promise.resolve(writing.reject(new IntegrityError('No USD rate on 18 Dec'))))

    expect(deleteMany).not.toHaveBeenCalled()
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })
    expect(useGrid.getState().rejected).toEqual({})
    expect(useUndoStore.getState().message).toBeUndefined()
  })

  const noOriginal = { originalAmount: null, originalCurrency: null }

  // The database refuses `toFinish: false` on a row with no category.
  it.each([
    ['period:2026-10', { periodStart: '2026-10', periodEnd: '2026-10', priceBeforeDiscount: null }],
    ['was:30', { periodStart: null, periodEnd: null, priceBeforeDiscount: 3000 }],
  ])('keeps %s typed in More while a row with no category is written', async (typed, kept) => {
    const { user, save } = await saveNewRow()

    await user.keyboard('llllll{Enter}')
    await user.keyboard(typed)
    await user.keyboard('{Tab}')
    await save.finish()
    save.show()

    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', {
      ...kept,
      ...noOriginal,
      shopId: null,
      refund: false,
    })
  })

  it('keeps both when More is edited again before the screen shows what it kept first', async () => {
    const { user, save } = await saveNewRow()

    await user.keyboard('llllll{Enter}was:30{Tab}')
    await user.click(moreCell())
    await user.keyboard('{Enter}period:2026-10{Tab}')
    await save.finish()
    save.show()

    expect(changeTransaction).toHaveBeenCalledTimes(2)
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      periodStart: '2026-10',
      periodEnd: '2026-10',
    })
  })

  it('only drops a row that was never saved, with no undo', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('{Enter}potato{Enter}')

    await prefix(user, 'x')

    expect(deleteMany).not.toHaveBeenCalled()
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })
    expect(useUndoStore.getState().message).toBeUndefined()
  })

  it('keeps what More held open over the swap of a row with no category', async () => {
    const { user, save } = await saveNewRow()

    await user.keyboard('llllll{Enter}was:30')
    await save.finish()
    save.show()
    await user.keyboard('{Tab}')

    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', {
      periodStart: null,
      periodEnd: null,
      priceBeforeDiscount: 3000,
      ...noOriginal,
      shopId: null,
      refund: false,
    })
  })

  it('fills the unit again for a quantity, as saving drops one that had none', async () => {
    stored.units = [{ id: 'kg', name: 'kg' }]
    stored.lastUnits = [{ itemId: 'potato', unitId: 'kg' }]
    const user = userEvent.setup()
    render(<WithCommands />)
    const save = holdSave()
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('{Enter}potato{Tab}')
    await user.keyboard('lll{Enter}5{Enter}')

    await user.keyboard('hhh{Enter}2{Tab}')
    await save.finish()
    save.show()

    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('t1', {
      quantity: 2000,
      unitId: 'kg',
      unitFilled: true,
    })
  })

  const reason = 'not a quantity, such as 1.21 or 2 pack (40 item)'

  it('leaves a refused value in its cell, marked with its reason, once the row is saved', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('l{Enter}two{Tab}')

    await user.keyboard('ll5{Enter}')

    expect(useEntered.getState()).toMatchObject({ ids: ['t1'], empty: {} })
    expect(screen.getByTitle(reason).textContent).toBe('two')
    expect(within(grid()).getByText('not kept')).toBeTruthy()
  })

  it('marks a value that is refused only after the row was swapped', async () => {
    const { user, save } = await saveNewRow()
    await save.finish()
    const writing = Promise.withResolvers<object>()
    changeTransaction.mockReturnValueOnce(writing.promise)

    await user.keyboard('hhhh{Enter}potato{Tab}')
    save.show()
    await act(() => Promise.resolve(writing.reject(new IntegrityError('The item is gone.'))))

    expect(screen.getByTitle('The item is gone.').textContent).toBe('Potato')
  })

  it('leaves a refused value in its cell on a new line of a receipt', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('l{Enter}two{Tab}')

    await user.keyboard('ll12{Tab}')

    expect(receipts.addReceiptLine).toHaveBeenCalledTimes(1)
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })
    expect(screen.getByTitle(reason).textContent).toBe('two')
    expect(within(receiptLines()[0]!).getByText('not kept')).toBeTruthy()
  })
})

describe('a transfer in "Reads as"', () => {
  beforeEach(() => {
    stored.wallets = [
      ...stored.wallets,
      wallet('usd', 'Dollars', 0, { currency: 'USD' }),
      wallet('usd-2', 'Safe', 0, { currency: 'USD' }),
      wallet('eur', 'Euros', 0, { currency: 'EUR' }),
    ]
    stored.listedRates = [{ id: 'r', currency: 'USD', rate: 19.2, startDate: '2026-12-10' }]
  })
  afterEach(() => {
    stored.listedRates = []
  })
  it.each([
    ['$cash > $card 5 date:12-01', []],
    ['$dollars > $cash 100 = 1950', []],
    ['$dollars > $cash 100 = 1950 date:12-01', ['USD rate']],
    ['$cash > $dollars 1950 = 100 date:12-01', ['USD rate']],
    ['$dollars > $safe 100 date:12-01', ['USD rate']],
    ['$euros > $dollars 100 = 110', ['EUR rate']],
    ['$euros > $dollars 100 = 110 date:12-01', ['EUR rate', 'USD rate']],
  ])('warns of the rates the list does not have for the day of %s', async (line, currencies) => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), line)
    const readsAs = within(screen.getByRole('region', { name: 'Reads as' }))
    expect(readsAs.queryAllByText(/^[A-Z]{3} rate$/).map((term) => term.textContent)).toEqual(
      currencies,
    )
    expect(readsAs.queryAllByText('none for this day')).toHaveLength(currencies.length)
  })
})

describe('what More refused', () => {
  it.each([
    ['Refund', '', '!refund'],
    ['To finish', '', '?'],
    ['Period', '2026-11', 'period:2026-11'],
    ['Before discount', '25', 'was:25.00'],
    ['Original amount', '1 usd', 'orig:1.00usd'],
    ['Shop', 'shop:Ak_gaya', 'shop:Ak_gaya'],
    ['Date', '12-17', 'date:2026-12-17'],
    ['Wallet', 'card', '$Card'],
  ])('gives way to %s kept in the details', async (name, typed, inMore) => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await prefix(user, '2')
    await user.keyboard('lllllllll{Enter}was:x{Enter}')
    expect(selectedCell().textContent).toBe('was:x')

    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    await user.click(valueOf(name))
    await user.keyboard('{Enter}')
    if (typed) {
      await user.keyboard('{Control>}a{/Control}')
      await user.keyboard(typed)
      await user.keyboard('{Enter}')
    }
    await prefix(user, 'n')
    expect(moreCell().textContent).toBe(inMore)
  })

  it('gives way to the rate kept in the details', async () => {
    stored.wallets = [wallet('usd', 'Dollars', 10_000, { currency: 'USD' })]
    stored.listedRates = [{ currency: 'USD', rate: 19.2, startDate: '2026-12-01' }]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await prefix(user, '2')
    await user.keyboard('lllllllll{Enter}was:x{Enter}')

    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    await user.click(valueOf('Rate'))
    await retype(user, '', '19.5')
    await prefix(user, 'n')
    expect(moreCell().textContent).toBe('')
  })

  it('stays when the event or the note is kept while the grid has their columns', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await prefix(user, '2')
    await user.keyboard('llllllllll{Enter}was:x{Enter}')

    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    await user.click(valueOf('Event'))
    await user.keyboard('{Enter}^Ramadan_2026{Enter}')
    await user.click(valueOf('Note'))
    await user.keyboard('{Enter}home{Enter}')
    await prefix(user, 'n')
    expect(moreCell().textContent).toBe('was:x')
  })

  it('stays when the details keep what More does not hold', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await prefix(user, '2')
    await user.keyboard('llllllllll{Enter}was:x{Enter}hhhhhh{Enter}30{Enter}')
    expect(moreCell().textContent).toBe('was:x')
  })
})

/** Moves by `keys` in the grid, and replaces what the cell there holds. */
async function retype(user: ReturnType<typeof userEvent.setup>, keys: string, typed: string) {
  if (keys) {
    await user.keyboard(keys)
  }
  await user.keyboard('{Enter}{Control>}a{/Control}')
  await user.keyboard(typed)
  await user.keyboard('{Enter}')
}

/** A grid with one row of a quantity, selected on its item cell. */
async function gridWithQuantity() {
  const user = userEvent.setup()
  render(<WithCommands />)
  await user.type(quickLine(), 'potato x2 370{Enter}')
  await prefix(user, '2')
  return user
}

const amountCell = () => within(within(grid()).getAllByRole('row')[1]!).getAllByRole('gridcell')[4]!

describe('a refused value', () => {
  it('of the quantity cell goes once the details keep the quantity', async () => {
    const user = await gridWithQuantity()
    await retype(user, 'l', 'x')
    expect(quantityCells()[0]).toBe('x')

    await user.click(rowOf('Today 18 December 2026', /Potato/))
    await user.click(valueOf('Quantity'))
    await retype(user, '', '3 kg')
    await prefix(user, 'n')
    expect(quantityCells()[0]).toBe('3')
  })

  it('stays when what is kept has nothing to do with it', async () => {
    const user = await gridWithQuantity()
    await retype(user, 'lllll', 'nope')
    await retype(user, 'h', '9')
    await retype(user, 'hhh', '3')
    expect(quantityCells()[0]).toBe('3')
    expect(within(grid()).getAllByRole('row')[1]!.textContent).toContain('nope')
  })
})

describe('a refund', () => {
  it('is typed with the category of the item, and shows as money back in the grid and the day', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato 12 !refund ; returned')
    const box = within(screen.getByRole('region', { name: 'Reads as' }))
    const refund = box.getByText('Refund')
    expect([refund.nextSibling?.textContent, refund.parentElement?.title]).toEqual(['yes', 'typed'])
    await user.keyboard('{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1200, categoryId: 'taxi', refund: true }),
    )
    expect(within(grid()).getByText('refund')).toBeTruthy()
    expect(within(grid()).getByText('12.00 TMT')).toBeTruthy()
    expect(rowOf('Today 18 December 2026', /refund \+12\.00 TMT/)).toBeTruthy()
  })

  it('takes money out of the outflow and of what just entered paid, and is no inflow', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '/taxi 12 !refund{Enter}')

    const flows = within(screen.getByRole('region', { name: 'Month flows' }))
    expect(flows.getByText('Inflow').nextSibling?.textContent).toBe('0.00')
    expect(flows.getByText('Outflow').nextSibling?.textContent).toBe('−8.00')
    expect(screen.getByText(/ entered · 8\.00 TMT out$/)).toBeTruthy()
  })

  it('stays in the line with the reason when the category is of income', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/salary 12 !refund{Enter}')

    expect(addTransaction).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(
      '!refund: a refund needs an expense category · Nothing saved',
    )
  })

  it('is offered no last price', async () => {
    stored.purchases = [
      {
        itemId: 'potato',
        productId: null,
        amount: -30_000,
        currency: 'TMT',
        quantity: 2000,
        unitId: 'unit-pack',
        sizeQuantity: null,
        sizeUnitId: null,
        shopId: 'ak-gaya',
        date: '2026-12-12',
        createdAt: '2026-12-12T10:00:00.000Z',
      },
    ]
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), 'potato x2 pack ')
    expect(screen.getByText(/^last 150/)).toBeTruthy()
    await user.type(quickLine(), '!refund')
    expect(screen.queryByText(/^last 150/)).toBeNull()
  })

  it('is set and cleared with !refund in the More cell', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    await prefix(user, '2')
    await user.keyboard('llllllllll{Enter}!refund{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ refund: true }),
    )
    expect(selectedCell().textContent).toBe('!refund')

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      't1',
      expect.objectContaining({ refund: false }),
    )
    expect(within(grid()).queryByText('refund')).toBeNull()
  })

  it('is saved from an empty row whose mark was typed before its amount', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llllllllll{Enter}!refund{Enter}')
    await user.keyboard('hhhhhh{Enter}20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 2000, refund: true }),
    )
  })

  it('is switched with Enter in the details, which offer it only in an expense category', async () => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
      entry('c', '2026-12-18', 'cash', -500),
    ]
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    expect(valueOf('Refund').textContent).toBe('no')
    await user.click(valueOf('Refund'))
    await user.keyboard('{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { refund: true })
    expect(valueOf('Refund').textContent).toBe('yes')
    expect(valueOf('Amount').textContent).toBe('+20.00 TMT')
    await user.keyboard('{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { refund: false })
    expect(valueOf('Refund').textContent).toBe('no')

    await choose(user, /Salary/)
    expect(within(fields()).queryByRole('rowheader', { name: 'Refund' })).toBeNull()
    await choose(user, /No category/)
    expect(within(fields()).queryByRole('rowheader', { name: 'Refund' })).toBeNull()
  })
})

describe('deleting from the list', () => {
  beforeEach(() => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
    ]
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
  })

  it('shows the add pane and keeps the keyboard in the list after the only transaction is deleted', async () => {
    stored.rows = [stored.rows![0]!]
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    await prefix(user, 'x')

    expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
    expect(quickLine()).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Transactions' }).matches(':focus')).toBe(true)
  })

  it('removes a deleted transaction from just entered and puts it back in its place with prefix u', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await user.click(
      screen.getAllByRole('button').find((button) => button.id === 'transaction-t2')!,
    )
    expect(useEntered.getState().ids).toEqual(['t1', 't2'])

    await prefix(user, 'x')

    expect(useEntered.getState().ids).toEqual(['t1'])
    expect(within(grid()).getAllByRole('row')).toHaveLength(2)
    await prefix(user, 'u')
    expect(useEntered.getState().ids).toHaveLength(2)
  })

  it('has prefix x delete the row with the keyboard when no transaction is chosen', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await prefix(user, 'x')
    expect(deleteMany).not.toHaveBeenCalled()

    await prefix(user, '1')
    const id = screen
      .getAllByRole('button')
      .find((button) => button.matches(':focus'))!
      .id.replace('transaction-', '')
    await prefix(user, 'x')

    expect(deleteMany).toHaveBeenCalledExactlyOnceWith([id])
  })
})

describe('a debt transaction', () => {
  const today = 'Today 18 December 2026'
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.categories = [
      ...stored.categories,
      category('debt', 'Debt', { kind: null, icon: 'handshake', color: 'indigo' }),
    ]
    stored.people = [...stored.people, { id: 'ali', name: 'Ali' }]
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
  })

  it('is read, saved with Enter and shown in the day card, and joins no total', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await user.type(quickLine(), '/taxi 20{Enter}')
    await user.type(quickLine(), '/de')
    expect(offeredNames()).toEqual(['Debt'])
    await user.type(quickLine(), 'bt @ali -500')
    expect(cell('Money out to Ali')).toEqual(['500.00 TMT', 'typed'])
    await user.keyboard('{Enter}')

    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        categoryId: 'debt',
        direction: 'out',
        amount: 50_000,
        personIds: ['ali'],
      }),
    )
    expect(quickLine()).toHaveProperty('value', '')
    const row = rowOf(today, /To Ali/)
    expect(within(row).getByText('−500.00 TMT').className).not.toMatch(/text-(good|danger)/)
    expect(within(grid()).getByText('@Ali')).toBeTruthy()
    // The taxi and the day's total.
    expect(within(day(today)).getAllByText('−20.00 TMT')).toHaveLength(2)
    expect(screen.getByText('2 entered · 20.00 TMT out')).toBeTruthy()

    await pick(user, wallets(), /Cash/)
    expect(within(day(today)).getByText('−520.00 TMT')).toBeTruthy()
  })

  it.each([
    ['/debt @ali 500', 'Nothing saved. Add a sign: -500 is money out, +500 is money in'],
    ['/debt @ali @wife -500', 'Nothing saved. A debt transaction has one person'],
  ])('is not saved from %s, with the reason', async (text, reason) => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), text)
    await user.keyboard('{Enter}')

    expect(statusText()).toBe(reason)
    expect(addTransaction).not.toHaveBeenCalled()
    expect(textarea().value).toBe(text)
  })

  it('is made with a new person by “Create …”, and from one of several pasted lines', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/debt @Guwanch{Tab}')
    expect(addPerson).toHaveBeenCalledWith('Guwanch')
    await user.keyboard('+300{Enter}')
    expect(rowOf(today, /From Guwanch/)).toBeTruthy()

    await user.click(quickLine())
    await user.paste(joined('/taxi 5', '/debt @ali +200', '/debt @ali 7'))
    expect(rowOf(today, /From Ali/).textContent).toContain('+200.00 TMT')
    expect(textarea().value).toBe('/debt @ali 7')
  })

  it('is refused and not offered while a receipt is open, nor can one be added to it', async () => {
    stored.receipts = { r1: receiptOf('r1') }
    stored.openReceipt = stored.receipts.r1
    stored.rows = [
      lineOf('milk', 'r1', 1),
      entry('lent', '2026-12-17', 'cash', -500, { categoryId: 'debt', personIds: '["ali"]' }),
    ]
    const user = startWithPalette()
    await user.type(quickLine(), '/')
    expect(offeredNames()).not.toContain('Debt')
    await user.type(quickLine(), 'debt @ali -500{Enter}')
    // The palette has a status of its own.
    expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain(
      '/debt: a receipt holds only what was bought · Nothing saved',
    )
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: /To Ali/ }))
    expect(await offeredFor(user, 'open receipt')).toEqual([])
  })
})

const pane = () => screen.getByRole('region', { name: 'Transaction' })
const fields = () => within(pane()).getByRole('grid', { name: 'Fields' })
const fieldRow = (name: string) =>
  within(fields())
    .getAllByRole('row')
    .find((row) => within(row).queryByRole('rowheader', { name }))!
const valueOf = (name: string) => within(fieldRow(name)).getAllByRole('gridcell')[0]!
const current = () => within(fields()).getByRole('gridcell', { selected: true })
const choose = (
  user: ReturnType<typeof userEvent.setup>,
  text: RegExp,
  date = 'Today 18 December 2026',
) => user.click(rowOf(date, text))

const offeredNames = () =>
  within(screen.getByRole('listbox', { name: 'Suggestions' }))
    .getAllByRole('option')
    .map((option) => option.textContent)

describe('the built-in categories', () => {
  beforeEach(() => {
    stored.wallets = [wallet('cash', 'Cash', 100_000)]
    stored.categories = [
      category('transport', 'Transport'),
      category('transfer', 'Transfer', { kind: null }),
      category('commission', 'Commission'),
    ]
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'transport' })]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('save an expense in Commission from the quick line, which never offers Transfer', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/')
    expect(offeredNames()).toEqual(['Transport', 'Commission'])

    await user.type(quickLine(), 'commission 5{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 'commission', amount: 500 }),
    )
  })

  it('offer Commission and not Transfer in a cell of the grid', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/transport 5{Enter}')
    await prefix(user, '2')
    await user.keyboard('lllll{Enter}')
    await user.clear(screen.getByLabelText('Edit category'))
    await user.keyboard('n')
    expect(offeredNames()).toEqual(['Transport', 'Commission'])
  })

  it('offer Commission and not Transfer in the details', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Transport/)
    await user.click(valueOf('Category'))
    await user.keyboard('{Enter}')
    await user.clear(screen.getByLabelText('Edit category'))
    await user.keyboard('n')
    expect(offeredNames()).toEqual(['Transport', 'Commission'])
  })
})

function rateRow() {
  const rate = within(screen.getByRole('region', { name: 'Reads as' })).queryByText('Rate')
  return rate ? [rate.nextSibling?.textContent, rate.parentElement?.title] : undefined
}

describe('the offer to make a rate current', () => {
  const offer = '1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?'
  beforeEach(() => {
    stored.wallets = [...stored.wallets, wallet('usd', 'Dollars', 10_000, { currency: 'USD' })]
    stored.listedRates = [{ id: 'r', currency: 'USD', rate: 19.2, startDate: '2026-12-01' }]
    saveRate.mockReset().mockResolvedValue('r2')
  })
  afterEach(() => {
    stored.listedRates = []
  })

  it('comes after an exchange, leaves the keyboard in the quick line, and one key takes it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.type(quickLine(), '$dollars > $cash 100 = 1950{Enter}')
    expect(screen.getByText(offer)).toBeTruthy()
    expect(quickLine().matches(':focus')).toBe(true)
    expect(saveRate).not.toHaveBeenCalled()
    const rows = stored.rows

    await prefix(user, 'u')
    expect(saveRate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ currency: 'USD', rate: 19.5, startDate: '2026-12-18' }),
    )
    expect(useUndoStore.getState().message).toBeUndefined()
    expect(stored.rows).toBe(rows)
  })

  // Worked back from the rounded amounts, these read as 19.5015 and 19.5008.
  it.each(['$dollars > $cash 3.33 rate:19.5', '$cash > $dollars 1000 rate:19.5'])(
    'says and saves the typed rate of %s',
    async (line) => {
      stored.listedRates = [{ id: 'r', currency: 'USD', rate: 19.4, startDate: '2026-12-01' }]
      const user = userEvent.setup()
      render(<WithCommands />)

      await user.type(quickLine(), line + '{Enter}')
      expect(undoNow().text).toBe('1 USD = 19.5 TMT (your rate: 19.4). Make it the current rate?')

      await prefix(user, 'u')
      expect(saveRate).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ currency: 'USD', rate: 19.5 }),
      )
    },
  )

  it('is one message with the day when the exchange is saved on another', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.type(quickLine(), '$dollars > $cash 100 = 1950 date:12-10{Enter}')
    expect(undoNow().text).toBe(`Saved on Thursday 10 December 2026. ${offer}`)

    await user.click(screen.getByRole('button', { name: /^Make current/ }))
    expect(saveRate).toHaveBeenCalledWith(expect.objectContaining({ startDate: '2026-12-10' }))
  })

  it('does not come at the rate of the list, whose day is still said, nor in one currency', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.type(quickLine(), '$dollars > $cash 100 = 1920{Enter}')
    await user.type(quickLine(), '$card > $cash 100{Enter}')
    expect(addTransfer).toHaveBeenCalledTimes(2)
    expect(useUndoStore.getState().message).toBeUndefined()

    await user.type(quickLine(), '$dollars > $cash 100 = 1920 date:12-10{Enter}')
    expect(undoNow().text).toBe('Saved on Thursday 10 December 2026.')
  })

  it('comes for an exchange among several lines', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.click(quickLine())
    await user.paste('$dollars > $cash 100 = 1950\n/taxi 20')

    await waitFor(() => expect(undoNow().text).toBe(offer))
  })

  it('says why when the rate is refused', async () => {
    saveRate.mockRejectedValue(new IntegrityError('The main currency has no rate of its own.'))
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '$dollars > $cash 100 = 1950{Enter}')

    await prefix(user, 'u')
    expect(undoNow().text).toBe('The main currency has no rate of its own.')
  })
})

describe('the rate of one transaction', () => {
  beforeEach(() => {
    stored.wallets = [
      wallet('cash', 'Cash', 100_000),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
    ]
    stored.listedRates = [
      { currency: 'USD', rate: 19, startDate: '2026-12-01' },
      { currency: 'USD', rate: 19.2, startDate: '2026-12-18' },
    ]
    stored.rows = [
      entry('typed', '2026-12-18', 'usd', -1000, { rate: 19.5, rateTyped: 1, note: 'lunch' }),
      entry('listed', '2026-12-17', 'usd', -500, { rate: 19, note: 'tea' }),
      entry('main', '2026-12-18', 'cash', -2000, { note: 'bus' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('says in Reads as where the rate comes from, for a wallet of another currency only', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.type(quickLine(), '20')
    expect(rateRow()).toBeUndefined()
    await user.type(quickLine(), ' $dollars')
    expect(rateRow()).toEqual(['19.2', 'from your rates'])
    await user.type(quickLine(), ' date:12-17')
    expect(rateRow()).toEqual(['19', 'from your rates'])
    await user.type(quickLine(), ' rate:19.5')
    expect(rateRow()).toEqual(['19.5', 'typed'])

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ walletId: 'usd', amount: 2000, rate: 19.5 }),
    )
  })

  it('is changed and cleared in the details, which have it for a wallet of another currency only', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /bus/)
    expect(fieldRow('Rate')).toBeUndefined()

    await choose(user, /lunch/)
    expect(valueOf('Rate').textContent).toBe('1 USD = 19.5 TMT')
    expect(within(pane()).getByText(/10\.00 rate:19\.5 \$Dollars/)).toBeTruthy()
    await user.click(valueOf('Rate'))
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Edit rate')).toHaveProperty('value', '19.5')
    await user.keyboard('{Control>}a{/Control}20,5{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('typed', { rate: 20.5 })
    await user.keyboard('{Enter}{Control>}a{/Control}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('typed', { rate: null })

    await choose(user, /tea/, 'Yesterday 17 December 2026')
    expect(within(pane()).getByText(/^5\.00 \$Dollars date:2026-12-17/)).toBeTruthy()
  })

  it('is in the More cell only when it was typed', async () => {
    const user = userEvent.setup()
    useEntered.setState({ ids: ['listed', 'typed'] })
    render(<WithCommands />)
    expect(grid().textContent).toContain('rate:19.5')
    expect(grid().textContent).not.toContain('rate:19 ')

    await prefix(user, '2')
    await user.keyboard('jllllllllll{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith(
      'typed',
      expect.objectContaining({ rate: null }),
    )
  })

  it('typed in More of an unsaved row goes when the row gets a wallet of another currency', async () => {
    const user = userEvent.setup()
    stored.settings = { 'add-pane-wallet': 'usd' }
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}llllllllll{Enter}rate:19.5{Enter}')

    await user.keyboard('{Enter}{Control>}a{/Control}$cash{Enter}')
    expect(grid().textContent).not.toContain('rate:')
    await user.keyboard('hhhhhh{Enter}20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ walletId: 'cash', amount: 2000, rate: null }),
    )
  })

  it('typed in More of an unsaved row is saved with it, in the wallet it was typed for', async () => {
    const user = userEvent.setup()
    stored.settings = { 'add-pane-wallet': 'usd' }
    render(<WithCommands />)
    await user.keyboard('{Alt>}r{/Alt}llllllllll{Enter}rate:19.5{Enter}')
    expect(grid().textContent).toContain('rate:19.5')

    act(() => void saveSetting('add-pane-wallet', 'cash'))
    await user.keyboard('hhhhhh{Enter}20{Enter}')

    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ walletId: 'usd', amount: 2000, rate: 19.5 }),
    )
  })
})

describe('the details pane', () => {
  beforeEach(() => {
    stored.wallets = [
      wallet('cash', 'Cash', 100_000),
      wallet('card', 'Card', 5000),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
    ]
    stored.listedRates = [{ currency: 'USD', rate: 19.5, startDate: '2026-12-01' }]
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary', itemId: 'potato' }),
      entry('c', '2026-12-17', 'usd', -1000, { rate: 19.5, note: 'lunch', toFinish: 1 }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('shows the transaction as a title, a table of field and value, and a quick line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await choose(user, /Taxi/)

    expect(within(pane()).getByRole('heading', { name: 'Transaction' })).toBeTruthy()
    expect(within(pane()).getByText(/Fri,? 18 Dec 2026 · Cash/)).toBeTruthy()
    // Beside the title and in the Amount row.
    expect(within(pane()).getAllByText('−20.00 TMT')).toHaveLength(2)
    expect(
      within(fields())
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Field', 'Value'])
    expect(
      within(fields())
        .getAllByRole('rowheader')
        .map((header) => header.textContent),
    ).toEqual([
      'Item',
      'Category',
      'Amount',
      'Quantity',
      'Before discount',
      'Period',
      'Original amount',
      'Refund',
      'Wallet',
      'People',
      'Tags',
      'Event',
      'Shop',
      'Date',
      'Note',
      'To finish',
      'Receipt',
    ])
    expect(valueOf('Amount').textContent).toBe('−20.00 TMT')
    expect(valueOf('To finish').textContent).toBe('no')
    expect(within(pane()).getByText('20.00 /Taxi $Cash date:2026-12-18 ; airport')).toBeTruthy()
  })

  it('shows the currency and rate of another wallet, and a transaction to finish', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)

    await choose(user, /lunch/, 'Yesterday 17 December 2026')

    expect(valueOf('Rate').textContent).toBe('1 USD = 19.5 TMT')
    expect(valueOf('To finish').textContent).toBe('yes')
  })

  it('is entered from the list with Enter, and left with h', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}')
    expect(current().matches(':focus')).toBe(true)
    expect(chosen()).toEqual(['transaction-a'])
    await user.keyboard('h')
    expect(focusedButton()).toBe('transaction-a')
  })

  it('shows the row the arrows start from when the list has the cursor but nothing is chosen', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, '1')
    await user.keyboard('{Enter}')

    expect(chosen()).toEqual(['transaction-a'])
    expect(current().matches(':focus')).toBe(true)
  })

  it('does not take the cursor while j and k show one transaction after another', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('j')

    expect(chosen()).toEqual(['transaction-b'])
    expect(focusedButton()).toBe('transaction-b')
    expect(within(fields()).getByText('Potato')).toBeTruthy()
  })

  it('moves between fields with the arrows and j k, and does nothing with other letters', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)
    await user.keyboard('{Enter}')

    await user.keyboard('j')
    expect(current()).toBe(valueOf('Category'))
    await user.keyboard('{ArrowDown}')
    expect(current()).toBe(valueOf('Amount'))
    await user.keyboard('k')
    expect(current()).toBe(valueOf('Category'))
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(current()).toBe(valueOf('Item'))
    await user.keyboard('ix')

    expect(current().matches(':focus')).toBe(true)
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
  })

  it('edits a field with Enter and the same suggestions as a grid cell, and keeps it with Enter', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)
    await user.keyboard('{Enter}j{Enter}')

    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'Taxi')
    await user.keyboard('sal')
    expect(screen.getByRole('listbox', { name: 'Suggestions' })).toBeTruthy()
    // The first Enter completes the name, as in the quick line, and the second keeps it.
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit category' })).toHaveProperty('value', 'Salary')
    await user.keyboard('{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('a', { categoryId: 'salary' })
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    expect(valueOf('Category').textContent).toBe('Salary')
    expect(valueOf('Amount').textContent).toBe('+20.00 TMT')
    expect(current()).toBe(valueOf('Category'))
    expect(current().matches(':focus')).toBe(true)
  })

  it('keeps the field and goes on to the next with Tab', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jj{Enter}7.5{Tab}')

    expect(changeTransaction).toHaveBeenCalledWith('a', { amount: 750 })
    expect(current()).toBe(valueOf('Quantity'))
  })

  it('edits the date, as a whole date or as month and day', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjjjjjjj{Enter}12-17{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('a', { date: '2026-12-17' })
    expect(valueOf('Date').textContent).toMatch(/Thu,? 17 Dec 2026/)
  })

  it('keeps nothing when editing is cancelled with Esc or the text is unchanged', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jj{Enter}99{Escape}')
    expect(current()).toBe(valueOf('Amount'))
    expect(valueOf('Amount').textContent).toBe('−20.00 TMT')
    await user.keyboard('{Enter}{Enter}')

    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('keeps a value it cannot read in the field, marked with its reason, and does not store it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjj{Enter}bank{Enter}')

    expect(changeTransaction).not.toHaveBeenCalled()
    expect(valueOf('Wallet').textContent).toBe('bank · no wallet')
    expect(valueOf('Wallet').getAttribute('aria-invalid')).toBe('true')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit wallet' })).toHaveProperty('value', 'bank')
  })

  it('does not keep what the database refuses, and shows the database’s words', async () => {
    changeTransaction.mockRejectedValue(new IntegrityError('No USD rate on 18 Dec'))
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjj{Enter}Dollars{Enter}')

    expect(valueOf('Wallet').textContent).toBe('Dollars · No USD rate on 18 Dec')
  })

  it('takes "Create …" for an item, makes the item and puts it on the transaction', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}{Enter}mango{Tab}')

    expect(changeTransaction).toHaveBeenCalledWith('a', {
      itemId: 'new:item:mango',
      newNames: [newName('item', 'mango')],
    })
  })

  it('edits People, Tags and Event as the quick line writes them', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjjj{Enter}@wife @my_son{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { personIds: ['wife', 'my-son'] })
    expect(current()).toBe(valueOf('Tags'))

    await user.keyboard('{Enter}#gift{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { tagIds: ['gift'] })
    await user.keyboard('{Enter}^renovation{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { eventId: 'renovation' })
  })

  it('sets the period, shows it for reading, and clears it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjj{Enter}2026-06..2026-11{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', {
      periodStart: '2026-06',
      periodEnd: '2026-11',
    })
    expect(valueOf('Period').textContent).toBe('Jun – Nov 2026')

    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit period' })).toHaveProperty(
      'value',
      '2026-06..2026-11',
    )
    await user.keyboard('{Control>}a{/Control}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { periodStart: null, periodEnd: null })
    expect(valueOf('Period').textContent).toBe('none')
  })

  it('sets and clears the price before discount', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjj{Enter}25.5{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { priceBeforeDiscount: 2550 })
    expect(valueOf('Before discount').textContent).toBe('−25.50 TMT')

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { priceBeforeDiscount: null })
    expect(valueOf('Before discount').textContent).toBe('none')
  })

  it('sets the original amount, shows the implied rate, and clears both', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjj{Enter}1 usd{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', {
      originalAmount: 100,
      originalCurrency: 'USD',
    })
    expect(valueOf('Original amount').textContent).toBe('−1.00 USD')
    expect(valueOf('Implied rate').textContent).toBe('1 USD = 20 TMT')
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Edit original amount')).toHaveProperty('value', '1.00 USD')
    await user.keyboard('{Escape}j{Enter}')
    expect(current()).toBe(valueOf('Implied rate'))
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    await user.keyboard('k')

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', {
      originalAmount: null,
      originalCurrency: null,
    })
    expect(valueOf('Original amount').textContent).toBe('none')
    expect(fieldRow('Implied rate')).toBeUndefined()
  })

  it('keeps an original amount that cannot be read in its field, with the reason', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjj{Enter}50 tmt{Enter}')
    expect(changeTransaction).not.toHaveBeenCalled()
    expect(valueOf('Original amount').textContent).toBe('50 tmt · the currency of the wallet')
  })

  it('sets and clears the Shop as shop:Name', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjjjjjj{Enter}shop:ak_gaya{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { shopId: 'ak-gaya' })
    expect(within(valueOf('Shop')).getByText('shop:Ak_gaya')).toBeTruthy()

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { shopId: null })
  })

  it('does not keep another marker in a People row, and takes "Create …" for a tag', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjjj{Enter}#gift{Enter}')
    expect(changeTransaction).not.toHaveBeenCalled()
    expect(valueOf('People').textContent).toBe('#gift · only @ people go here')

    await user.keyboard('j{Enter}#bribe{Tab}')
    expect(changeTransaction).toHaveBeenCalledWith('a', {
      tagIds: ['new:tag:bribe'],
      newNames: [newName('tag', 'bribe')],
    })
  })

  it('switches "to finish" with Enter, without an editor', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Taxi/)

    await user.keyboard('{Enter}jjjjjjjjjjjjjjj')
    expect(current()).toBe(valueOf('To finish'))
    await user.keyboard('{Enter}')

    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    expect(changeTransaction).toHaveBeenCalledWith('a', { toFinish: true })
    expect(valueOf('To finish').textContent).toBe('yes')
    await user.keyboard('{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('a', { toFinish: false })
    expect(valueOf('To finish').textContent).toBe('no')
  })

  it('shows why "to finish" cannot be cleared when there is no category', async () => {
    changeTransaction.mockRejectedValue(
      new IntegrityError('“to finish” can be cleared only with a category'),
    )
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /lunch/, 'Yesterday 17 December 2026')

    await user.keyboard('{Enter}jjjjjjjjjjjjjjj{Enter}')

    expect(valueOf('To finish').textContent).toBe(
      'no · “to finish” can be cleared only with a category',
    )
  })

  it('deletes with prefix x and brings it back with prefix u, in the list and just entered', async () => {
    const user = userEvent.setup()
    useEntered.setState({ ids: ['a'] })
    render(<WithCommands />)
    await choose(user, /airport/)

    await user.keyboard('{Enter}')
    await prefix(user, 'x')

    expect(deleteMany).toHaveBeenCalledWith(['a'])
    expect(focusedButton()).toBe('transaction-b')
    expect(
      within(day('Today 18 December 2026')).queryByRole('button', { name: /airport/ }),
    ).toBeNull()
    expect(useEntered.getState().ids).not.toContain('a')
    expect(undoNow().text).toBe('Transaction deleted.')

    await prefix(user, 'u')

    expect(restoreMany).toHaveBeenCalledOnce()
    expect(
      within(day('Today 18 December 2026')).getByRole('button', { name: /airport/ }),
    ).toBeTruthy()
    expect(useEntered.getState().ids).toContain('a')
  })
})

const text = (name: string) => valueOf(name).textContent
/** From the first field down to this one, which it opens. */
async function edit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.keyboard('kkkkkkkkk')
  while (current() !== valueOf(name)) {
    await user.keyboard('j')
  }
  await user.keyboard('{Enter}')
}

/** Opens the debt transaction in the list with the keyboard. */
async function openedDebt() {
  const user = userEvent.setup()
  render(<WithCommands />)
  await choose(user, /To Ali/)
  await user.keyboard('{Enter}')
  return user
}

describe('the details of a debt transaction', () => {
  beforeEach(() => {
    stored.categories = [
      ...stored.categories,
      category('debt', 'Debt', { kind: null, icon: 'handshake', color: 'indigo' }),
    ]
    stored.people = [...stored.people, { id: 'ali', name: 'Ali' }]
    stored.rows = [
      entry('lent', '2026-12-18', 'cash', -50_000, {
        categoryId: 'debt',
        personIds: '["ali"]',
        note: 'for the car',
      }),
    ]
  })

  it('are a field for every fact it has, and no others', async () => {
    await openedDebt()

    expect(within(pane()).getByRole('heading', { name: 'Debt' })).toBeTruthy()
    expect(
      within(fields())
        .getAllByRole('rowheader')
        .map(({ textContent: name }) => [name, text(name)]),
    ).toEqual([
      ['Person', '@Ali'],
      ['Amount', '−500.00 TMT'],
      ['Wallet', 'Cash'],
      ['Date', expect.stringMatching(/Fri,? 18 Dec 2026/)],
      ['Original amount', 'none'],
      ['Tags', 'none'],
      ['Note', 'for the car'],
    ])
    expect(current()).toBe(valueOf('Person'))
    expect(
      within(pane()).getByText('/Debt @Ali -500.00 $Cash date:2026-12-18 ; for the car'),
    ).toBeTruthy()
  })

  it('take an amount only with its sign, which says which way the money moved', async () => {
    const user = await openedDebt()

    await edit(user, 'Amount')
    expect(screen.getByLabelText('Edit amount')).toHaveProperty('value', '-500.00')
    await user.keyboard('200{Enter}')
    expect(text('Amount')).toBe('200 · needs a sign: -500 is money out, +500 is money in')
    expect(changeTransaction).not.toHaveBeenCalled()

    // The edit starts again from what was refused.
    await user.keyboard('{Enter}{Home}+{Enter}')
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('lent', {
      amount: 20_000,
      direction: 'in',
    })
    expect(text('Amount')).toBe('+200.00 TMT')
  })

  it('take exactly one person', async () => {
    const user = await openedDebt()

    await edit(user, 'Person')
    await user.clear(screen.getByLabelText('Edit person'))
    await user.keyboard('{Enter}')
    expect(text('Person')).toContain('a debt transaction has exactly one person')
    await user.keyboard('{Enter}@ali @wife{Enter}')
    expect(text('Person')).toBe('@ali @Wife · a debt transaction has exactly one person')
    expect(changeTransaction).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    await user.clear(screen.getByLabelText('Edit person'))
    await user.keyboard('@wife{Enter}')
    expect(changeTransaction).toHaveBeenCalledExactlyOnceWith('lent', { personIds: ['wife'] })
    expect(text('Person')).toBe('@Wife')
  })

  it('change the other fields by keyboard as on any row, without the direction', async () => {
    const user = await openedDebt()

    await edit(user, 'Wallet')
    // Tab keeps the value and goes on.
    await user.keyboard('card{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('lent', { walletId: 'card' })
    expect(current()).toBe(valueOf('Date'))
    await user.keyboard('{Enter}12-17{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('lent', { date: '2026-12-17' })
    await user.keyboard('{Enter}25 usd{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('lent', {
      originalAmount: 2500,
      originalCurrency: 'USD',
    })
    await user.keyboard('{Enter}#gift{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('lent', { tagIds: ['gift'] })
    await user.keyboard('{Enter}for the house{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('lent', { note: 'for the house' })
  })

  it('are never those of an ordinary transaction, which is refused Debt as its category', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' })]
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await user.click(valueOf('Category'))
    await user.keyboard('{Enter}debt{Enter}')

    expect(text('Category')).toBe('debt · for a debt, type /debt @ali -500')
    expect(changeTransaction).not.toHaveBeenCalled()
  })
})

const fieldTitles = () =>
  within(fields())
    .getAllByRole('rowheader')
    .map((header) => header.textContent)

describe('the details of a correction', () => {
  beforeEach(() => {
    stored.wallets = [wallet('cash', 'Cash', 100_000)]
    stored.categories = [
      category('taxi', 'Taxi'),
      category('salary', 'Salary', { kind: 'income' }),
      category('correction', 'Correction', { kind: null }),
    ]
    stored.rows = [
      entry('missing', '2026-12-18', 'cash', -1250, { categoryId: 'correction' }),
      entry('found', '2026-12-17', 'cash', 700, { categoryId: 'correction' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('are the ordinary ones, with no Refund row and no quick line', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Correction/)

    expect(valueOf('Category').textContent).toBe('Correction')
    expect(valueOf('Amount').textContent).toBe('−12.50 TMT')
    expect(fieldTitles()).toEqual([
      'Item',
      'Category',
      'Amount',
      'Quantity',
      'Before discount',
      'Period',
      'Original amount',
      'Wallet',
      'People',
      'Tags',
      'Event',
      'Shop',
      'Date',
      'Note',
      'To finish',
      'Receipt',
    ])
    expect(within(pane()).queryByText('As a quick line')).toBeNull()
  })

  it('keep a refused category in the row, and take another one with the amount unchanged', async () => {
    const reason = 'a correction of money out needs an expense category'
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Correction/)

    changeTransaction.mockRejectedValueOnce(new IntegrityError(reason))
    await user.keyboard('{Enter}j{Enter}Salary{Enter}')
    expect(valueOf('Category').textContent).toBe(`Salary · ${reason}`)

    await user.keyboard('{Enter}')
    await user.clear(screen.getByLabelText('Edit category'))
    await user.keyboard('Taxi{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('missing', { categoryId: 'taxi' })
    expect(valueOf('Category').textContent).toBe('Taxi')
    expect(valueOf('Amount').textContent).toBe('−12.50 TMT')
    expect(fieldTitles()).toContain('Refund')
    expect(within(pane()).getByText('12.50 /Taxi $Cash date:2026-12-18')).toBeTruthy()
  })

  it('show found money given an expense category as a refund', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Correction/, 'Yesterday 17 December 2026')
    await user.keyboard('{Enter}j{Enter}Taxi{Enter}')

    expect(valueOf('Amount').textContent).toBe('+7.00 TMT')
    expect(valueOf('Refund').textContent).toBe('yes')
  })

  it('take an amount without a sign', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await choose(user, /Correction/)
    await user.keyboard('{Enter}jj{Enter}')
    expect(screen.getByLabelText('Edit amount')).toHaveProperty('value', '12.50')
    await user.keyboard('{Control>}a{/Control}9{Enter}')

    expect(changeTransaction).toHaveBeenCalledWith('missing', { amount: 900 })
    expect(valueOf('Amount').textContent).toBe('−9.00 TMT')
  })
})

describe('the details of a transfer', () => {
  const today = 'Today 18 December 2026'
  beforeEach(() => {
    stored.categories = [
      ...stored.categories,
      category('transfer', 'Transfer', { kind: null, icon: 'repeat', color: 'slate' }),
      category('commission', 'Commission'),
    ]
    stored.wallets = [
      ...stored.wallets,
      wallet('safe', 'Safe', 0),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
    ]
    stored.listedRates = [{ id: 'r', currency: 'USD', rate: 19.2, startDate: '2026-12-01' }]
    saveRate.mockReset().mockResolvedValue('r2')
  })
  afterEach(() => {
    stored.listedRates = []
  })
  /** Enters the line and opens its row in the list with the keyboard. */
  async function opened(line: string, title: RegExp) {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), line)
    await user.keyboard('{Enter}')
    await user.click(rowOf(today, title))
    await user.keyboard('{Enter}')
    return user
  }
  it('are a field for every fact, with the sign of what each wallet lost and gained', async () => {
    await opened('$dollars > $cash 100 = 1950 fee:5 #gift ; bazaar', /Dollars → Cash/)

    expect(within(pane()).getByRole('heading', { name: 'Transfer' })).toBeTruthy()
    expect(
      within(fields())
        .getAllByRole('rowheader')
        .map(({ textContent: name }) => [name, text(name)]),
    ).toEqual([
      ['From', 'Dollars'],
      ['To', 'Cash'],
      ['Amount out', '−100.00 USD'],
      ['Amount in', '+1,950.00 TMT'],
      ['Rate', '1 USD = 19.5 TMT'],
      ['Fee', '−5.00 USD'],
      ['Tags', '#gift'],
      ['Date', expect.stringMatching(/Fri,? 18 Dec 2026/)],
      ['Note', 'bazaar'],
    ])
    expect(
      within(pane()).getByText(
        '$Dollars > $Cash 100.00 = 1950.00 fee:5.00 #gift date:2026-12-18 ; bazaar',
      ),
    ).toBeTruthy()
  })

  it('are the same from either wallet’s list', async () => {
    const user = await opened('$cash > $card 520 fee:5', /Cash → Card/)
    const whole = pane().textContent
    expect(within(fields()).queryByRole('rowheader', { name: 'Amount in' })).toBeNull()
    expect(within(fields()).queryByRole('rowheader', { name: 'Rate' })).toBeNull()

    await pick(user, wallets(), /Cash/)
    await user.click(rowOf(today, /To Card/))
    expect(pane().textContent).toBe(whole)
    await pick(user, wallets(), /Card/)
    await user.click(rowOf(today, /From Cash/))
    expect(pane().textContent).toBe(whole)
  })

  it('take the date, the tags and the note by keyboard for the whole transfer', async () => {
    const user = await opened('$cash > $card 520 fee:5', /Cash → Card/)

    await edit(user, 'Tags')
    // Tab keeps the value and goes on.
    await user.keyboard('#new{Tab}')
    await waitFor(() =>
      expect(changeTransfer).toHaveBeenCalledWith('transfer-1', {
        tagIds: ['new:tag:new'],
        newNames: [newName('tag', 'new')],
      }),
    )
    expect(current()).toBe(valueOf('Date'))
    await user.keyboard('j{Enter}savings{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { note: 'savings' })
    await edit(user, 'Date')
    await user.clear(screen.getByRole('textbox', { name: 'Edit date' }))
    await user.keyboard('12-17{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { date: '2026-12-17' })

    const moved = rowOf('Yesterday 17 December 2026', /Cash → Card/)
    expect(moved.textContent).toContain('fee 5.00 TMT · #new · savings')
    expect(screen.queryByRole('region', { name: today })).toBeNull()
  })

  it('take a wallet, and keep the one of the other half in the row with the reason', async () => {
    const user = await opened('$cash > $card 520', /Cash → Card/)

    await edit(user, 'To')
    await user.keyboard('Safe{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { toWalletId: 'safe' })
    expect(rowOf(today, /Cash → Safe/)).toBeTruthy()

    await user.keyboard('{Enter}Cash{Enter}')
    expect(text('To')).toBe('Cash · a transfer is between two different wallets')
    expect(current()).toBe(valueOf('To'))
    // Editing it again starts from what was refused.
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit to' })).toHaveProperty('value', 'Cash')
    await user.keyboard('Card{Enter}')
    expect(text('To')).toBe('Card')
  })

  it('add a fee, refuse one of zero and clear it', async () => {
    const user = await opened('$cash > $card 520', /Cash → Card/)
    expect(text('Fee')).toBe('none')

    await edit(user, 'Fee')
    await user.keyboard('5{Enter}')
    expect(text('Fee')).toBe('−5.00 TMT')
    expect(rowOf(today, /Cash → Card/).textContent).toContain('fee 5.00 TMT')

    await user.keyboard('{Enter}0{Enter}')
    expect(text('Fee')).toBe('0 · must be above zero')

    await user.keyboard('{Enter}{Backspace}{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { fee: null })
    expect(text('Fee')).toBe('none')
    expect(rowOf(today, /Cash → Card/).textContent).not.toContain('fee')
  })

  it('show the rate of the new amounts, which is offered as the current one', async () => {
    const user = await opened('$dollars > $cash 100 = 1920', /Dollars → Cash/)
    expect(useUndoStore.getState().message).toBeUndefined()

    await edit(user, 'Amount in')
    await user.keyboard('1950{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { amountIn: 195_000 })
    expect(text('Rate')).toBe('1 USD = 19.5 TMT')
    expect(undoNow().text).toBe('1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?')
    expect(current().matches(':focus')).toBe(true)
    // The rate is worked out, so Enter has nothing to edit.
    await user.keyboard('j{Enter}')
    expect(current()).toBe(valueOf('Rate'))
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()

    await edit(user, 'Amount out')
    await user.keyboard('97.5{Enter}')
    expect(changeTransfer).toHaveBeenLastCalledWith('transfer-1', { amountOut: 9750 })
    expect(undoNow().text).toContain('1 USD = 20 TMT')
    await prefix(user, 'u')
    expect(saveRate).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ currency: 'USD', rate: 20, startDate: '2026-12-18' }),
    )
  })

  it('offer no rate when anything but an amount changes', async () => {
    const user = await opened('$dollars > $cash 100 = 1950', /Dollars → Cash/)
    useUndoStore.setState({ message: undefined })
    await edit(user, 'Note')
    await user.keyboard('bazaar{Enter}')
    await edit(user, 'Fee')
    await user.keyboard('5{Enter}')
    expect(changeTransfer).toHaveBeenCalledTimes(2)
    expect(useUndoStore.getState().message).toBeUndefined()
  })
})

async function entered(...lines: string[]) {
  const user = userEvent.setup()
  render(<WithCommands />)
  for (const line of lines) {
    await user.type(quickLine(), line)
    await user.keyboard('{Enter}')
  }
  return user
}
const gridTexts = () =>
  within(grid())
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('gridcell')
        .map(({ textContent }) => textContent),
    )
const columnAt = (name: string) =>
  within(grid())
    .getAllByRole('columnheader')
    .findIndex((header) => header.textContent === name)
/** The cell of a transfer in the first row, whose first cell spans up to the amount. */
const transferCell = (name: string) =>
  within(within(grid()).getAllByRole('row')[1]!).getAllByRole('gridcell')[
    columnAt(name) - columnAt('Amount') + 1
  ]!

describe('a transfer in the grid', () => {
  const today = 'Today 18 December 2026'
  beforeEach(() => {
    stored.categories = [
      ...stored.categories,
      category('transfer', 'Transfer', { kind: null, icon: 'repeat', color: 'slate' }),
      category('commission', 'Commission'),
    ]
    stored.wallets = [
      ...stored.wallets,
      wallet('safe', 'Safe', 0),
      wallet('usd', 'Dollars', 10_000, { currency: 'USD' }),
    ]
    stored.listedRates = [{ id: 'r', currency: 'USD', rate: 19.2, startDate: '2026-12-01' }]
  })
  afterEach(() => {
    stored.listedRates = []
  })
  it('is one row for the two halves and the fee', async () => {
    await entered('/taxi 20', '$dollars > $cash 100 = 1950 fee:5 #gift date:12-17 ; bazaar')

    const rows = gridTexts()
    expect(rows).toHaveLength(2)
    expect(rows[1]).toEqual([
      'Transfer Dollars → Cash',
      '−100.00 USD+1,950.00 TMT',
      '',
      '',
      '#gift',
      '',
      'bazaar',
      '$Dollars > $Cash = 1950.00 fee:5.00 date:2026-12-17',
    ])
    // The taxi alone: the fee is in another currency.
    expect(screen.getByText(/ entered · 20\.00 TMT out · 1 in another currency$/)).toBeTruthy()
  })

  it('has the keys pass over what cannot be edited, sideways and up and down', async () => {
    const user = await entered('/taxi 20', '$cash > $card 520 #gift ; savings', '/taxi 7')

    await prefix(user, '2')
    await user.keyboard('j')
    expect(selectedRow().textContent).toContain('−7.00')
    await user.keyboard('kllllj')
    const row = selectedRow()
    expect(row.textContent).toContain('Cash → Card')
    const walked = [selectedCell().textContent]
    for (let step = 0; step < 3; step++) {
      await user.keyboard('l')
      walked.push(selectedCell().textContent)
    }
    expect(walked).toEqual(['−520.00 TMT', '#gift', 'savings', '> $Card'])
    expect(selectedRow()).toBe(row)
    expect(inGrid()).toEqual([rowOf(today, /Cash → Card/).id])
  })

  it('takes every cell through the change of the transfer, and the details show the same', async () => {
    const user = await entered('$cash > $card 520')
    await prefix(user, '2')

    await user.keyboard('{Enter}530{Tab}{Enter}#gift{Tab}{Enter}rent{Tab}')
    await user.keyboard('{Enter}$safe > $cash fee:5 date:12-17{Enter}')
    expect(changeTransfer.mock.calls).toEqual([
      ['transfer-1', { amountOut: 53_000 }],
      ['transfer-1', { tagIds: ['gift'] }],
      ['transfer-1', { note: 'rent' }],
      ['transfer-1', { fromWalletId: 'safe', toWalletId: 'cash', fee: 500, date: '2026-12-17' }],
    ])
    expect(changeTransaction).not.toHaveBeenCalled()

    await user.click(rowOf('Yesterday 17 December 2026', /Safe → Cash/))
    expect(text('Amount out')).toBe('−530.00 TMT')
    expect(text('Fee')).toBe('−5.00 TMT')
    expect(text('Note')).toBe('rent')

    await user.keyboard('{Enter}')
    await edit(user, 'Fee')
    await user.keyboard('7{Enter}')
    await prefix(user, 'n')
    expect(transferCell('More').textContent).toBe('$Safe > $Cash fee:7.00 date:2026-12-17')
  })

  it.each(['{Enter}', '{End} fee:5{Enter}'])(
    'stays between its wallets when another is chosen above the list while More is edited, and %s ends it',
    async (typed) => {
      const user = await entered('$cash > $card 520')
      await prefix(user, '2')
      await user.keyboard('lll{Enter}')
      await pick(user, wallets(), /Safe/)
      await user.click(screen.getByRole('textbox', { name: 'Edit more' }))
      await user.keyboard(typed)
      expect(changeTransfer.mock.calls.flat()).not.toContainEqual(
        expect.objectContaining({ fromWalletId: expect.anything() as unknown }),
      )
      expect(transferCell('More').textContent).toContain('$Cash > $Card')
    },
  )

  it('keeps what is refused in the cell with the reason, until the details change the same', async () => {
    const user = await entered('$cash > $card 520 fee:5')
    await prefix(user, '2')

    await user.keyboard('lll{Enter}> $cash{Enter}')
    expect(selectedCell().textContent).toBe('> $Cash')
    expect(screen.getByText('Not kept: a transfer is between two different wallets')).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('textbox', { name: 'Edit more' })).toHaveProperty('value', '> $Cash')
    await user.keyboard('$safe > $card fee:5{Enter}')
    expect(screen.queryByText(/^Not kept/)).toBeNull()

    await user.keyboard('{Enter}$safe > $card shop:Ak_gaya{Enter}')
    expect(selectedCell().textContent).toBe('$safe > $card shop:Ak_gaya')
    expect(
      screen.getByText('Not kept: only the two wallets, =, fee: and date: go in More'),
    ).toBeTruthy()

    await user.click(rowOf(today, /Safe → Card/))
    await user.keyboard('{Enter}')
    await edit(user, 'Fee')
    await user.keyboard('{Backspace}{Enter}')
    await prefix(user, 'n')
    expect(transferCell('More').textContent).toBe('$Safe > $Card')
  })

  it('gives up what a folded More refused once the details keep the note', async () => {
    const user = await entered('$cash > $card 520 fee:5 ; old')
    act(() => useGrid.setState({ folded: ['event', 'note'] }))
    await prefix(user, '2')
    await user.keyboard('lll{Enter}{Control>}a{/Control}> $card fee:x ; old{Enter}')
    expect(transferCell('More').textContent).toBe('> $card fee:x ; old')

    await user.click(rowOf(today, /Cash → Card/))
    await user.keyboard('{Enter}')
    await edit(user, 'Note')
    await user.keyboard('{Control>}a{/Control}new{Enter}')
    await prefix(user, 'n')
    expect(transferCell('More').textContent).toBe('> $Card fee:5.00 ; new')
  })

  async function editDetails(
    user: ReturnType<typeof userEvent.setup>,
    row: RegExp,
    name: string,
    typed: string,
  ) {
    await user.click(rowOf(today, row))
    await user.keyboard('{Enter}')
    await edit(user, name)
    await user.keyboard('{Control>}a{/Control}')
    await user.keyboard(typed)
    await user.keyboard('{Enter}')
    await prefix(user, 'n')
  }

  it.each([
    ['From', '$cash > $card 520', /Cash → Card/, 'Safe', '$Safe > $Card'],
    ['To', '$cash > $card 520', /Cash → Card/, 'Safe', '> $Safe'],
    ['Amount in', '$cash > $dollars 1950 = 100', /Cash → Dollars/, '110', '> $Dollars = 110.00'],
    ['Date', '$cash > $card 520', /Cash → Card/, '12-18{Backspace}7', '> $Card'],
  ])(
    'gives up what More refused once the details keep %s',
    async (name, line, row, typed, inMore) => {
      const user = await entered(line)
      await prefix(user, '2')
      await retype(user, 'lll', 'nope')
      expect(transferCell('More').textContent).toBe('nope')

      await editDetails(user, row, name, typed)
      expect(transferCell('More').textContent).toContain(inMore)
    },
  )

  it('gives up what the details refused once More is kept', async () => {
    const user = await entered('$cash > $dollars 1950 = 100 fee:5')
    const row = /Cash → Dollars/
    await editDetails(user, row, 'To', 'Cash')
    await editDetails(user, row, 'Amount in', '0')
    await editDetails(user, row, 'Fee', '0')
    await editDetails(user, row, 'Date', 'x')
    await user.click(rowOf(today, row))
    for (const name of ['To', 'Amount in', 'Fee', 'Date']) {
      expect(text(name)).toContain(' · ')
    }

    await user.click(transferCell('More'))
    await retype(user, '', '> $dollars = 120 fee:7')
    await user.click(rowOf(today, row))
    expect(['To', 'Amount in', 'Fee', 'Date'].map((name) => text(name))).toEqual([
      'Dollars',
      '+120.00 USD',
      '−7.00 TMT',
      'Fri, 18 Dec 2026',
    ])
  })

  it('says so when keeping a cell fails', async () => {
    const user = await entered('$cash > $card 520')
    await prefix(user, '2')
    changeTransfer.mockRejectedValueOnce(new Error('the disk is full'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await user.keyboard('lll{Enter}> $safe{Enter}')

    expect(screen.getByText('Not kept: could not save the change')).toBeTruthy()
  })

  it('gives up a note that the details refused once a folded More is kept', async () => {
    const user = await entered('$cash > $card 520 ; old')
    act(() => useGrid.setState({ folded: ['event', 'note'] }))
    changeTransfer.mockRejectedValueOnce(new IntegrityError('No.'))
    await editDetails(user, /Cash → Card/, 'Note', 'new')
    await user.click(rowOf(today, /Cash → Card/))
    expect(text('Note')).toBe('new · No.')

    await user.click(transferCell('More'))
    await retype(user, '', '> $card ; newer')
    await user.click(rowOf(today, /Cash → Card/))
    expect(text('Note')).toBe('newer')
  })

  it('keeps what More refused when the note has a column, and what More does not hold', async () => {
    const user = await entered('$cash > $card 520')
    await prefix(user, '2')
    await retype(user, 'lll', 'nope')
    await editDetails(user, /Cash → Card/, 'Note', 'new')
    await editDetails(user, /Cash → Card/, 'Tags', '@nope')
    expect(transferCell('More').textContent).toBe('nope')

    await user.click(transferCell('More'))
    await retype(user, '', '> $safe')
    expect(transferCell('More').textContent).toBe('> $Safe')
    expect(transferCell('Tags').textContent).toBe('@nope')
  })

  it('keeps an edit before a new row is added, and adds none when it is refused', async () => {
    const user = await entered('$cash > $card 520')
    await prefix(user, '2')

    await user.keyboard('{Enter}0{Alt>}r{/Alt}')
    expect(await screen.findByText(/^Not kept/)).toBeTruthy()
    expect(gridTexts()).toHaveLength(1)

    await user.keyboard('{Enter}530{Alt>}r{/Alt}')
    await waitFor(() => expect(gridTexts()).toHaveLength(2))
    expect(transferCell('Amount').textContent).toBe('−530.00 TMT')
  })

  it('offers the rate when an amount of an exchange changes, and not for the rest of More', async () => {
    const user = await entered('$dollars > $cash 100 = 1920')
    await prefix(user, '2')

    await user.keyboard('lll{Enter}$dollars > $cash = 1920 fee:5{Enter}')
    expect(changeTransfer).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().message).toBeUndefined()

    await user.keyboard('{Enter}$dollars > $cash = 1950 fee:5{Enter}')
    expect(undoNow().text).toBe('1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?')

    await user.keyboard('hhh{Enter}97.5{Enter}')
    expect(undoNow().text).toContain('1 USD = 20 TMT')
  })

  it('is deleted from the grid with its message, and undo puts it back in its place', async () => {
    const user = await entered('/taxi 20', '$cash > $card 520 fee:5', '/taxi 7')
    const before = gridTexts()
    await prefix(user, '2')
    await user.keyboard('llllj')

    await prefix(user, 'x')
    expect(deleteMany).toHaveBeenCalledOnce()
    expect(undoNow().text).toBe('Transfer deleted.')
    expect(gridTexts()).toEqual([before[0], before[2]])
    expect(selectedRow().textContent).toContain('−7.00')

    await prefix(user, 'u')
    expect(gridTexts()).toEqual(before)
  })

  it('leaves the grid when it is deleted in the list of the to wallet, and undo puts it back', async () => {
    const user = await entered('/taxi 20', '$cash > $card 520 fee:5', '/taxi 7')
    await pick(user, wallets(), /Card/)
    const before = gridTexts()
    await user.click(rowOf(today, /From Cash/))

    await prefix(user, 'x')
    expect(useEntered.getState().ids).toHaveLength(2)

    await prefix(user, 'u')
    await prefix(user, 'n')
    expect(gridTexts()).toEqual(before)
  })

  it('is new, scrolled to and marked as selected in the list of the to wallet', async () => {
    const scrolledTo = vi.fn()
    Element.prototype.scrollIntoView = scrolledTo
    const user = userEvent.setup()
    render(<WithCommands />)
    await pick(user, wallets(), /Card/)
    scrolledTo.mockClear()
    await user.type(quickLine(), '$cash > $card 520 fee:5{Enter}')

    const row = rowOf(today, /From Cash/)
    expect(row.getAttribute('aria-current')).toBe('true')
    expect(scrolledTo).toHaveBeenCalledWith({ block: 'center' })
    expect(scrolledTo.mock.contexts).toContain(row)

    await prefix(user, '2')
    expect(inGrid()).toEqual([row.id])
  })

  it('stays the chosen row when the list goes from one of its wallets to the other', async () => {
    const user = await entered('/taxi 20 $card', '$cash > $card 520', '/taxi 7 $card')
    await user.click(rowOf(today, /Cash → Card/))
    for (const [name, title] of [
      [/Card/, /From Cash/],
      [/Cash/, /To Card/],
      [/All/, /Cash → Card/],
    ] as const) {
      await pick(user, wallets(), name)
      expect(rowOf(today, title).getAttribute('aria-pressed')).toBe('true')
    }

    await pick(user, wallets(), /Card/)
    act(() => rowOf(today, /From Cash/).focus())
    await user.keyboard('j')
    expect(rowOf(today, /7\.00/).getAttribute('aria-pressed')).toBe('true')
  })

  it('gets a cell it has when the row above it is deleted', async () => {
    const user = await entered('/taxi 20', '$cash > $card 520')
    await prefix(user, '2')
    await prefix(user, 'x')

    expect(selectedCell()).toBe(transferCell('Amount'))
    expect(hasFocus(selectedCell())).toBe(true)
  })

  it('is not repeated, and an empty row does not become one', async () => {
    const user = await entered('$cash > $card 520')
    await user.keyboard('{Alt>}a{/Alt}')
    expect(gridTexts()).toHaveLength(1)

    await user.keyboard('{Alt>}r{/Alt}')
    await waitFor(() => expect(gridTexts()).toHaveLength(2))
    await user.keyboard('{Escape}')
    const emptyRow = within(grid()).getAllByRole('row')[2]!
    await user.click(within(emptyRow).getAllByRole('gridcell').at(-1)!)
    await user.keyboard('{Enter}> $card{Enter}')
    expect(screen.getByText(/^Not kept: only \$, \?, date:/)).toBeTruthy()
    expect(addTransfer).toHaveBeenCalledOnce()
  })
})

describe('a debt transaction in the grid', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.categories = [
      ...stored.categories,
      category('debt', 'Debt', { kind: null, icon: 'handshake', color: 'indigo' }),
    ]
    stored.people = [...stored.people, { id: 'ali', name: 'Ali' }]
  })

  it('is a row in the same columns, with empty cells for what it never has', async () => {
    await entered('/debt @ali +200 $card #gift orig:10usd date:12-17')

    expect(gridTexts()).toEqual([
      [
        '',
        '',
        '',
        '',
        '+200.00 TMT',
        'Debt',
        '@Ali',
        '#gift',
        '',
        '',
        '$Card orig:10.00usd date:2026-12-17',
      ],
    ])
    expect(within(grid()).getByText('+200.00 TMT').className).not.toContain('text-good')
  })

  it('has the keys pass over what cannot be edited, sideways and up and down', async () => {
    const user = await entered('/taxi 20', '/debt @ali -500 #gift orig:10usd', '/taxi 7')
    await prefix(user, '2')
    await user.keyboard('j')
    expect(selectedRow().textContent).toContain('−7.00')

    await user.keyboard('kllllj')
    const walked = [selectedCell().textContent]
    for (let step = 0; step < 5; step++) {
      await user.keyboard('l')
      walked.push(selectedCell().textContent)
    }
    const cells = ['−500.00 TMT', '@Ali', '#gift', '', 'orig:10.00usd', 'orig:10.00usd']
    expect(walked).toEqual(cells)
  })

  it('is where Tab enters the grid when it is the first row', async () => {
    const user = await entered('/debt @ali -500')
    await prefix(user, '2')
    expect(selectedCell().textContent).toBe('−500.00 TMT')
  })

  it('is fixed cell by cell, and never loses its sign or its person', async () => {
    const user = await entered('/debt @ali -500')
    await prefix(user, '2')

    await user.keyboard('{Enter}600{Enter}')
    expect(
      screen.getByText('Not kept: needs a sign: -500 is money out, +500 is money in'),
    ).toBeTruthy()
    expect(selectedCell().textContent).toBe('600')
    expect(changeTransaction).not.toHaveBeenCalled()

    await user.keyboard('+600{Enter}')
    expect(screen.queryByText(/^Not kept/)).toBeNull()
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { amount: 60_000, direction: 'in' })
    expect(selectedCell().textContent).toBe('+600.00 TMT')

    await user.keyboard('l{Enter}{Control>}a{/Control}@ali @wife {Enter}')
    expect(screen.getByText('Not kept: a debt transaction has exactly one person')).toBeTruthy()
    await user.keyboard('{Backspace}{Enter}')
    expect(screen.getByText('Not kept: a debt transaction has exactly one person')).toBeTruthy()
    expect(changeTransaction).toHaveBeenCalledOnce()
    await user.keyboard('{Enter}@wife {Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { personIds: ['wife'] })

    await user.keyboard('{Enter}#gift {Tab}{Enter}for the car{Tab}{Enter}shop:Ak_gaya {Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { note: 'for the car' })
    expect(screen.getByText('Not kept: only $, orig: and date: go in More')).toBeTruthy()
    await user.keyboard('{Backspace}orig:5usd date:12-17{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', {
      originalAmount: 500,
      originalCurrency: 'USD',
      date: '2026-12-17',
    })
    expect(gridTexts()[0]).toEqual([
      '',
      '',
      '',
      '',
      '+600.00 TMT',
      'Debt',
      '@Wife',
      '#gift',
      '',
      'for the car',
      'orig:5.00usd date:2026-12-17',
    ])
  })

  it('is not repeated, and no other row becomes one', async () => {
    const user = await entered('/taxi 20', '/debt @ali -500')
    await user.keyboard('{Alt>}a{/Alt}')
    expect(gridTexts()).toHaveLength(2)

    await user.keyboard('{Alt>}r{/Alt}')
    await waitFor(() => expect(gridTexts()).toHaveLength(3))
    await user.keyboard('{Escape}')
    const reason = 'Not kept: for a debt, type /debt @ali -500'
    for (const row of [1, 3]) {
      const cells = within(within(grid()).getAllByRole('row')[row]!).getAllByRole('gridcell')
      const cell = cells[columnAt('Category')]!
      await user.click(cell)
      await user.keyboard('{Backspace}Debt')
      expect(screen.queryByRole('listbox', { name: 'Suggestions' })).toBeNull()
      await user.keyboard('{Enter}')
      // Enter moved to the row below.
      await user.click(cell)
      expect(cell.textContent).toBe('Debt')
      expect(screen.getByText(reason)).toBeTruthy()
    }
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('is deleted from the grid, and undo puts it back in its place', async () => {
    const user = await entered('/taxi 20', '/debt @ali -500', '/taxi 7')
    const before = gridTexts()
    await prefix(user, '2')
    await user.keyboard('llllj')

    await prefix(user, 'x')
    expect(deleteMany).toHaveBeenCalledExactlyOnceWith(['t2'])
    expect(gridTexts()).toEqual([before[0], before[2]])

    await prefix(user, 'u')
    expect(gridTexts()).toEqual(before)
  })
})

describe('the place of the undo message', () => {
  it('is at the bottom of the list column, and is let go when the page goes', () => {
    const { unmount } = render(<TransactionsPage />)

    const place = useUndoStore.getState().place!
    // The place is a plain element with no role, so it can only be found by where it sits.
    // The list sits in its pane, the next element up.
    // eslint-disable-next-line testing-library/no-node-access
    const listPane = screen.getByRole('region', { name: 'Transactions' }).parentElement
    // eslint-disable-next-line testing-library/no-node-access
    expect(place.previousElementSibling).toBe(listPane)

    unmount()
    expect(useUndoStore.getState().place).toBeUndefined()
  })
})

const badges = () =>
  screen
    .queryAllByText(/^[123]$/, { selector: '[data-pane] > span' })
    .map((badge) => badge.textContent)

describe('panes', () => {
  beforeEach(() => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('moves to the list with prefix 1, to the add pane with 2 and to the quick line with 3, keeping what is typed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'bread')

    await prefix(user, '1')
    expect(focusedButton()).toBe('transaction-a')
    await prefix(user, '2')
    expect(dateButton().matches(':focus')).toBe(true)
    await prefix(user, '3')
    expect(quickLine().matches(':focus')).toBe(true)
    expect(quickLine()).toHaveProperty('value', 'bread')
  })

  it('moves to the selected cell of the grid with prefix 2, and back to it after another pane', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, '2')
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedRow().textContent).toContain('20.00')
    await user.keyboard('jllll')
    await prefix(user, '1')
    await prefix(user, '2')
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedCell().textContent).toContain('9,000.00')
  })

  it('goes back to the row the list was left on with prefix 1', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await prefix(user, '1')
    await user.keyboard('jj')
    await prefix(user, '2')
    expect(current().matches(':focus')).toBe(true)
    await prefix(user, '1')
    expect(focusedButton()).toBe('transaction-b')
  })

  it('moves to the current field of the open transaction with prefix 2', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)

    await prefix(user, '2')
    expect(current().matches(':focus')).toBe(true)
    await user.keyboard('jj')
    await prefix(user, '1')
    await prefix(user, '2')
    expect(current()).toBe(valueOf('Amount'))
    expect(current().matches(':focus')).toBe(true)
  })

  it('closes the details and returns to adding with prefix 3', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'bread')
    await choose(user, /Taxi/)

    await prefix(user, '3')
    expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
    expect(chosen()).toEqual([])
    expect(quickLine().matches(':focus')).toBe(true)
    expect(quickLine()).toHaveProperty('value', 'bread')
  })

  it('steps through 1, 2 and 3 with prefix Tab while adding, and back with Shift+Tab, wrapping', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await prefix(user, '{Tab}')
    expect(focusedButton()).toBe('transaction-a')
    await prefix(user, '{Tab}')
    expect(dateButton().matches(':focus')).toBe(true)
    await prefix(user, '{Tab}')
    expect(quickLine().matches(':focus')).toBe(true)
    await prefix(user, '{Shift>}{Tab}{/Shift}')
    expect(dateButton().matches(':focus')).toBe(true)
    await prefix(user, '{Shift>}{Tab}{/Shift}')
    await prefix(user, '{Shift>}{Tab}{/Shift}')
    expect(quickLine().matches(':focus')).toBe(true)
  })

  it('steps through 1 and 2 only with a transaction open', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)

    await prefix(user, '{Tab}')
    expect(current().matches(':focus')).toBe(true)
    await prefix(user, '{Tab}')
    expect(focusedButton()).toBe('transaction-a')
    await prefix(user, '{Shift>}{Tab}{/Shift}')
    expect(current().matches(':focus')).toBe(true)
    expect(screen.getByRole('region', { name: 'Transaction' })).toBeTruthy()
  })

  it('keeps a cell being edited when the prefix moves away, as Tab does', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await user.keyboard('llll{Enter}{Control>}a{/Control}35')
    await prefix(user, '3')

    expect(quickLine().matches(':focus')).toBe(true)
    expect(changeTransaction).toHaveBeenCalledWith('t1', { amount: 3500 })
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).toBeNull()
    await prefix(user, '2')
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedCell().textContent).toContain('35.00')
  })

  it('keeps a field of the details being edited when the prefix moves away', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await prefix(user, '2')

    await user.keyboard('jj{Enter}{Control>}a{/Control}35')
    await prefix(user, '1')

    expect(focusedButton()).toBe('transaction-a')
    expect(changeTransaction).toHaveBeenCalledWith('a', { amount: 3500 })
    await prefix(user, '2')
    expect(current()).toBe(valueOf('Amount'))
    expect(current().matches(':focus')).toBe(true)
  })

  it('keeps nothing from a cell being edited when a click moves the focus away', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await user.keyboard('lll{Enter}{Control>}a{/Control}35')
    await user.click(screen.getByLabelText('Wallet shown'))
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('keeps nothing from a field of the details being edited when a click moves the focus away', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await prefix(user, '2')

    await user.keyboard('jj{Enter}{Control>}a{/Control}35')
    await user.click(screen.getByLabelText('Wallet shown'))
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('gives the keyboard back to the active pane on the next key when the focus is on nothing', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, '1')
    await user.keyboard('jj')

    act(() => rowOf('Today 18 December 2026', /Salary/).blur())
    await user.keyboard('x')

    expect(focusedButton()).toBe('transaction-b')
  })

  it('makes a pane active when it is clicked, so the next key goes there', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.click(screen.getByText('0 entered · 0.00 TMT out'))
    expect(quickLine().matches(':focus')).toBe(false)
    await user.keyboard('x')

    expect(dateButton().matches(':focus')).toBe(true)
  })

  it('puts the keyboard in the list when the open transaction goes away', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await prefix(user, '2')

    act(() => {
      stored.rows = stored.rows!.filter(({ id }) => id !== 'a')
      live.changed()
    })

    expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
    expect(focusedButton()).toBe('transaction-b')
  })

  it('opens in the list, on the chosen row, when a transaction is chosen', () => {
    useList.setState({ chosen: 'b' })
    render(<WithCommands />)

    expect(focusedButton()).toBe('transaction-b')
  })

  it('shows the number of each pane only while armed', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(badges()).toEqual([])
    await user.keyboard('{Control>}b{/Control}')
    expect(badges()).toEqual(['1', '2', '3'])
    await user.keyboard('{Escape}')
    expect(badges()).toEqual([])
  })
})

describe('keys without the prefix', () => {
  beforeEach(() => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('change nothing when a word is typed with the list active', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await prefix(user, 'x')
    await choose(user, /Salary/)

    await user.keyboard('undo the dates now')

    expect(deleteMany).toHaveBeenCalledOnce()
    expect(restoreMany).not.toHaveBeenCalled()
    expect(chosen()).toEqual(['transaction-b'])
    expect(focusedButton()).toBe('transaction-b')
    expect(quickLine()).toHaveProperty('value', '')
  })

  it('cross from the list into the details only with Enter, and back only with h', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)

    await user.keyboard('l{ArrowRight}')
    expect(focusedButton()).toBe('transaction-a')
    await user.keyboard('{Enter}')
    expect(current().matches(':focus')).toBe(true)
    await user.keyboard('{ArrowLeft}{Escape}n')
    expect(current().matches(':focus')).toBe(true)
    expect(current()).toBe(valueOf('Item'))
    expect(chosen()).toEqual(['transaction-a'])
    await user.keyboard('h')
    expect(focusedButton()).toBe('transaction-a')
  })

  it('keep the keyboard in the grid at its edges, editing or not', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await user.keyboard('j{Escape}{ArrowDown}j')
    expect(selectedRow().textContent).toContain('9,000.00')
    expect(selectedCell().matches(':focus')).toBe(true)

    await user.keyboard('llll{Enter}{Control>}a{/Control}90{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t2', { amount: 9000 })
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedCell().textContent).toContain('90.00')

    await user.keyboard('lllllll')
    expect(selectedCell().textContent).toBe('')
    await user.keyboard('{Enter}{Tab}')
    expect(selectedCell().matches(':focus')).toBe(true)
    expect(selectedCell()).toBe(within(selectedRow()).getAllByRole('gridcell').at(-1))
    expect(quickLine().matches(':focus')).toBe(false)
  })

  it('keep the keyboard in the quick line on Esc and Up when it is empty', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await user.keyboard('x{Escape}{Escape}')
    expect(quickLine()).toHaveProperty('value', '')
    await user.keyboard('{Escape}{ArrowUp}')
    expect(quickLine().matches(':focus')).toBe(true)
    expect(within(grid()).queryByRole('gridcell', { selected: true })).toBeNull()
  })

  it('do not delete or undo with d and u in the list, the details or the grid', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')
    await user.keyboard('du')
    await choose(user, /airport/)
    await user.keyboard('du{Enter}du')

    expect(deleteMany).not.toHaveBeenCalled()
    expect(restoreMany).not.toHaveBeenCalled()
  })
})

describe('deleting and undoing with the prefix', () => {
  beforeEach(() => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
    useList.setState({ month: undefined, chosen: undefined, paneOpen: false })
    useDetails.setState({ field: 'item', editing: undefined, focus: false })
  })

  it('deletes the chosen transaction from the list, moves on to the next, and undoes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)

    await prefix(user, 'x')
    expect(deleteMany).toHaveBeenCalledWith(['a'])
    expect(chosen()).toEqual(['transaction-b'])
    expect(focusedButton()).toBe('transaction-b')

    await prefix(user, 'u')
    expect(restoreMany).toHaveBeenCalledOnce()
    expect(within(day('Today 18 December 2026')).getAllByRole('button')).toHaveLength(2)
  })

  it('deletes the open transaction from the details and puts the keyboard in the list', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await user.keyboard('{Enter}')

    await prefix(user, 'x')

    expect(deleteMany).toHaveBeenCalledWith(['a'])
    expect(focusedButton()).toBe('transaction-b')
  })

  it('deletes the selected row of the grid and stays in the grid', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await prefix(user, 'x')
    expect(deleteMany).toHaveBeenCalledWith(['t1'])
    expect(selectedRow().textContent).toContain('9,000.00')
    expect(selectedCell().matches(':focus')).toBe(true)

    await prefix(user, 'x')
    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
    expect(dateButton().matches(':focus')).toBe(true)
  })

  it('deletes nothing from the quick line, and types nothing', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)

    await prefix(user, 'x')

    expect(deleteMany).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', '')
  })
})

// happy-dom never matches :focus on a select, so the focus is read where it is kept.
// eslint-disable-next-line testing-library/no-node-access
const hasFocus = (element: Element) => element === document.activeElement
const monthButtons = () =>
  within(screen.getByRole('group', { name: 'Month' })).getAllByRole('button')

describe('Tab in a pane', () => {
  beforeEach(() => {
    stored.rows = [
      entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi', note: 'airport' }),
      entry('b', '2026-12-18', 'card', 900_000, { categoryId: 'salary' }),
    ]
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('walks the wallet shown, Add, the search line, the months and the list in pane 1, the list as one stop, wrapping both ways', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, '1')

    await user.keyboard('{Tab}')
    expect(hasFocus(wallets())).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Add' }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('textbox', { name: 'Search' }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Advanced search' }))).toBe(true)
    await user.keyboard('{Tab}{Tab}{Tab}')
    expect(hasFocus(monthButtons().at(-1)!)).toBe(true)
    await user.keyboard('{Tab}')
    expect(focusedButton()).toBe('transaction-a')

    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(hasFocus(monthButtons().at(-1)!)).toBe(true)
    await user.keyboard('{Shift>}{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}{/Shift}')
    expect(hasFocus(wallets())).toBe(true)
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(focusedButton()).toBe('transaction-a')
  })

  it('walks the top row and the grid in pane 2 while adding, the grid as one stop, wrapping both ways', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Previous day' }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(dateButton())).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Next day' }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: /Clear/ }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(selectedCell())).toBe(true)
    expect(selectedRow().textContent).toContain('20.00')

    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(hasFocus(screen.getByRole('button', { name: /Clear/ }))).toBe(true)
    await user.keyboard('{Shift>}{Tab}{Tab}{Tab}{Tab}{/Shift}')
    expect(hasFocus(selectedCell())).toBe(true)
  })

  it('walks the open transaction in pane 2, its fields as one stop, wrapping both ways', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await prefix(user, '2')
    await user.keyboard('jj')

    // Back to the list shows only on a phone, but the tests have no styles.
    await user.keyboard('{Tab}')
    expect(hasFocus(screen.getByRole('button', { name: 'Back to the list' }))).toBe(true)
    await user.keyboard('{Tab}')
    expect(hasFocus(valueOf('Amount'))).toBe(true)
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(hasFocus(screen.getByRole('button', { name: 'Back to the list' }))).toBe(true)
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(hasFocus(valueOf('Amount'))).toBe(true)
  })

  it('keeps a cell being edited and goes to the next field, and stays on the last field of the last row', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await enterTwo(user)
    await prefix(user, '2')

    await user.keyboard('llll{Enter}{Control>}a{/Control}35{Tab}')
    expect(changeTransaction).toHaveBeenCalledWith('t1', { amount: 3500 })
    expect(within(selectedCell()).getByText('Taxi')).toBeTruthy()

    await user.keyboard('jllllllllll{Enter}{Tab}')
    expect(selectedRow().textContent).toContain('9,000.00')
    expect(hasFocus(selectedCell())).toBe(true)
    expect(selectedCell()).toBe(within(selectedRow()).getAllByRole('gridcell').at(-1))
  })

  it('takes a suggestion in the quick line, and does nothing there without one', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)

    await user.type(quickLine(), '5 br{Tab}')
    expect(quickLine()).toHaveProperty('value', '5 Bread ')
    await user.keyboard('{Tab}')
    expect(hasFocus(quickLine())).toBe(true)
    await user.keyboard('{Shift>}{Tab}{/Shift}')
    expect(hasFocus(quickLine())).toBe(true)
    expect(quickLine()).toHaveProperty('value', '5 Bread ')
  })

  it('never reaches the undo message', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => showMessage('Deleted', () => Promise.resolve()))
    await prefix(user, '1')

    await user.keyboard('{Tab}')
    expect(hasFocus(wallets())).toBe(true)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy()
  })
})

const slip = () => screen.getByRole('complementary', { name: 'Receipt' })
const field = (name: string) => within(slip()).getByRole('textbox', { name })
const totalCheck = () => within(slip()).getByRole('group', { name: 'Total check' })
const receiptLines = () => within(grid()).getAllByRole('row').slice(1)

async function startReceiptByKey() {
  const user = userEvent.setup()
  render(<WithCommands />)
  await prefix(user, 'r')
  return user
}

describe('a receipt', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
  })

  it('starts with the date and wallet filled in and the cursor on the shop, from any pane', async () => {
    const user = await startReceiptByKey()
    expect(hasFocus(field('Edit shop name'))).toBe(true)
    expect(field('Date')).toHaveProperty('value', '2026-12-18')
    expect(field('Wallet')).toHaveProperty('value', 'Cash')
    expect(screen.queryByRole('button', { name: /^Date for all/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Clear/ })).toBeNull()

    await prefix(user, 'r')
    await prefix(user, '1')
    await prefix(user, 'r')
    expect(hasFocus(field('Edit shop name'))).toBe(true)
  })

  it('starts from the details of a transaction by going back to the add pane', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000)]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('j{Enter}')
    act(() => useList.setState({ chosen: 'a' }))
    await prefix(user, '2')
    await prefix(user, 'r')
    expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
    expect(hasFocus(field('Edit shop name'))).toBe(true)
  })

  it('fills the header by keyboard, then types lines that take it', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('ak{Enter}')
    expect(field('Edit shop name')).toHaveProperty('value', 'Ak gaya')
    await user.keyboard('{Enter}')
    expect(hasFocus(field('Edit date'))).toBe(true)
    await user.keyboard('{Control>}a{/Control}12-10{Tab}')
    expect(hasFocus(field('Edit wallet'))).toBe(true)
    await user.keyboard('{Control>}a{/Control}card{Enter}')
    await user.keyboard('#home{Enter}{Enter}')
    await user.keyboard('@wife{Tab}')
    await user.keyboard('^ram{Tab}')
    expect(field('Tags')).toHaveProperty('value', '#home-ag')
    expect(field('People')).toHaveProperty('value', '@Wife')
    await prefix(user, '2')
    act(() => field('Event').focus())
    expect(field('Edit event')).toHaveProperty('value', '^Ramadan_2026')
    await user.keyboard('{Enter}')
    expect(hasFocus(field('Edit note'))).toBe(true)
    await user.keyboard('for guests{Enter}')
    expect(hasFocus(field('Edit discount'))).toBe(true)
    await user.keyboard('{Enter}25{Enter}')
    expect(hasFocus(field('Edit printed total'))).toBe(true)
    expect(field('Note')).toHaveProperty('value', 'for guests')
    expect(field('Shop')).toHaveProperty('value', 'Ak gaya')
    expect(field('Date')).toHaveProperty('value', '2026-12-10')

    await prefix(user, '3')
    expect(field('Wallet')).toHaveProperty('value', 'Card')
    await user.keyboard('potato 20{Enter}')
    await user.keyboard('$cash bread 5{Enter}')

    expect(addTransaction).not.toHaveBeenCalled()
    expect(receipts.addReceiptLine).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        date: '2026-12-10',
        walletId: 'card',
        shopId: 'ak-gaya',
        tagIds: ['home-ag'],
        personIds: ['wife'],
        eventId: 'ramadan',
      }),
    )
    expect(receipts.addReceiptLine).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ walletId: 'cash', shopId: 'ak-gaya' }),
    )
    expect(receiptLines()).toHaveLength(2)
    expect(hasFocus(quickLine())).toBe(true)
    // The list follows the date of the receipt.
    expect(screen.getByRole('button', { name: /Potato/ })).toBeTruthy()
  })

  it('names the receipt as the source of the date, wallet and shop', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('ak gaya{Tab}')
    await prefix(user, '3')
    const reads = within(screen.getByRole('region', { name: 'Reads as' }))
    expect(reads.getAllByTitle('receipt')).toHaveLength(3)
    await user.keyboard('$card 5')
    expect(reads.getAllByTitle('receipt')).toHaveLength(2)
  })

  it('saves a line that drops the tag of the receipt, which the suggestions name', async () => {
    stored.openReceipt = {
      id: 'r1',
      date: '2026-12-18',
      walletId: 'cash',
      shopId: null,
      eventId: null,
      personIds: ['wife'],
      tagIds: ['home-ag'],
      note: '',
      printedTotal: null,
    }
    const user = userEvent.setup()
    render(<WithCommands />)
    const reads = within(screen.getByRole('region', { name: 'Reads as' }))
    expect(reads.getAllByTitle('receipt')).toHaveLength(4)

    await user.type(quickLine(), 'potato 20 #-')
    const suggested = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(suggested.map((option) => option.textContent)).toEqual([
      expect.stringContaining('home-ag'),
    ])
    await user.keyboard('{Tab}')
    expect(quickLine()).toHaveProperty('value', 'potato 20 #-home-ag ')
    expect(reads.getAllByTitle('receipt')).toHaveLength(3)
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenCalledWith(
      expect.objectContaining({ tagIds: [], personIds: ['wife'] }),
    )
    expect(field('Tags')).toHaveProperty('value', '#home-ag')
  })

  it('gives an empty row the people, tags and event of the header', async () => {
    const user = await startReceiptByKey()
    act(() => field('Tags').focus())
    await user.keyboard('#gift{Tab}')
    await user.keyboard('{Alt>}r{/Alt}')
    expect(grid().textContent).toContain('#gift')
    await user.keyboard('llll12{Tab}')
    expect(receipts.addReceiptLine).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1200, tagIds: ['gift'] }),
    )
  })

  it('makes the tag that Create offers', async () => {
    const user = await startReceiptByKey()
    act(() => field('Tags').focus())
    await user.keyboard('#gift #new_year{Tab}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalledWith({
      tagIds: ['gift', 'new:tag:new year'],
      newNames: [newName('tag', 'new year')],
    })
    expect(field('Tags')).toHaveProperty('value', '#gift #new_year')
  })

  it('makes the shop that Create offers', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('Teke bazaar{Tab}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalledWith({
      shopId: 'new:shop:teke bazaar',
      newNames: [newName('shop', 'Teke bazaar')],
    })
    expect(field('Shop')).toHaveProperty('value', 'Teke bazaar')
    expect(hasFocus(field('Edit date'))).toBe(true)
  })

  it('walks back with Shift+Tab, and on to the grid with Tab', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Tab}{Tab}{Shift>}{Tab}{/Shift}')
    expect(hasFocus(field('Edit date'))).toBe(true)
    await user.keyboard('{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}{Tab}')
    const close = within(slip()).getByRole('button', { name: /Close receipt/ })
    expect(hasFocus(close)).toBe(true)

    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    await prefix(user, '2')
    act(() => screen.getByRole('textbox', { name: 'Printed total' }).focus())
    await user.keyboard('{Tab}')
    const [cell] = within(grid()).getAllByRole('gridcell')
    expect(hasFocus(cell!)).toBe(true)
  })

  it('keeps a value that cannot be read in its field with the reason, until it can', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Tab}{Control>}a{/Control}13-45{Tab}')
    expect(field('Date')).toHaveProperty('value', '13-45')
    expect(field('Date').getAttribute('aria-invalid')).toBe('true')
    expect(slip().textContent).toContain('Not kept: not a day')
    expect(receipts.changeReceiptHeader).not.toHaveBeenCalled()

    await user.click(field('Date'))
    await user.keyboard('{Control>}a{/Control}12-17{Tab}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalledWith({ date: '2026-12-17' })
    expect(slip().textContent).not.toContain('Not kept')
  })

  it('keeps a field left by a click, and gives back the old value on Escape', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('bereket bazaar')
    await user.click(quickLine())
    expect(field('Shop')).toHaveProperty('value', 'Bereket bazaar')
    await user.click(field('Shop'))
    await user.keyboard('x{Escape}{Escape}')
    expect(field('Edit shop name')).toHaveProperty('value', 'Bereket bazaar')
  })

  it('closes with the same key, back on the date button when a header field had the keyboard', async () => {
    const user = await startReceiptByKey()
    await prefix(user, 'r')
    expect(screen.queryByRole('complementary', { name: 'Receipt' })).toBeNull()
    expect(hasFocus(dateButton())).toBe(true)
  })

  it('leaves the keyboard and the text in the quick line, and the date and wallet for single lines', async () => {
    stored.settings = { 'add-pane-date': '2026-12-15', 'add-pane-wallet': 'card' }
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato')
    await prefix(user, 'r')
    expect(quickLine()).toHaveProperty('value', 'potato')
    await user.keyboard('{Tab}{Control>}a{/Control}12-01{Tab}{Control>}a{/Control}cash{Tab}')
    await prefix(user, '3')
    await prefix(user, 'r')
    expect(hasFocus(quickLine())).toBe(true)
    expect(quickLine()).toHaveProperty('value', 'potato')

    await user.keyboard(' 20{Enter}')
    expect(addTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ date: '2026-12-15', walletId: 'card', shopId: null }),
    )
  })

  it('shows only the lines of the receipt in the grid, and only the single ones after it', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 7{Enter}')
    await prefix(user, 'r')
    expect(screen.getByText('No lines on this receipt yet')).toBeTruthy()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    expect(receiptLines()).toHaveLength(1)
    expect(grid().textContent).toContain('Potato')

    await user.keyboard('{Alt>}c{/Alt}')
    expect(grid().textContent).toContain('Potato')
    await prefix(user, 'r')
    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
    expect(stored.rows).toHaveLength(2)
  })

  it('goes to the date button when the selected line leaves the grid', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    await prefix(user, '2')
    act(() => within(grid()).getAllByRole('gridcell')[0]!.focus())
    await prefix(user, 'r')
    expect(hasFocus(dateButton())).toBe(true)
    expect(useGrid.getState().selected).toBeUndefined()
  })

  it('makes an empty row its line, and discards one that is not saved when it closes', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llll12{Tab}')
    expect(receipts.addReceiptLine).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 1200, walletId: 'cash' }),
    )
    expect(receiptLines()).toHaveLength(1)

    await user.keyboard('{Alt>}r{/Alt}')
    expect(screen.getByText('not saved')).toBeTruthy()
    await user.keyboard('{Alt>}c{/Alt}')
    expect(screen.getByText('not saved')).toBeTruthy()
    await prefix(user, 'r')
    expect(useEntered.getState()).toMatchObject({ ids: [], empty: {} })
  })

  it('leaves no row behind in just entered when a line filled in the grid closes with it', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('lll12{Tab}')
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    expect(receiptLines()).toHaveLength(2)

    await prefix(user, 'r')
    expect(screen.getByText('Nothing entered yet')).toBeTruthy()
  })

  it('refuses a shop and a date in the More cell of a line', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[10]!)
    await user.keyboard('{Enter}shop:bereket_bazaar{Enter}')
    expect(screen.getByText('Not kept: set on the receipt')).toBeTruthy()
    expect(changeTransaction).not.toHaveBeenCalled()
  })

  it('is open when the app opens with one, with the cursor in the quick line', () => {
    stored.openReceipt = {
      id: 'r1',
      date: '2026-11-05',
      walletId: 'card',
      shopId: 'ak-gaya',
      eventId: null,
      personIds: [],
      tagIds: [],
      note: 'for guests',
      printedTotal: 2500,
    }
    stored.rows = [
      entry('a', '2026-11-05', 'card', -2000, { receiptId: 'r1', position: 1 }),
      entry('b', '2026-11-05', 'card', -500),
    ]
    render(<WithCommands />)
    expect(field('Shop')).toHaveProperty('value', 'Ak gaya')
    expect(receiptLines()).toHaveLength(1)
    expect(field('Note')).toHaveProperty('value', 'for guests')
    expect(field('Printed total')).toHaveProperty('value', '25.00')
    expect(within(totalCheck()).getByText('5.00 missing')).toBeTruthy()
    expect(hasFocus(quickLine())).toBe(true)
  })

  it('marks a header change that one line cannot take, keeping it in its field with the reason', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    receipts.changeReceiptHeader.mockRejectedValueOnce(new IntegrityError('No USD rate on 1 Dec'))
    await user.click(field('Date'))
    await user.keyboard('{Control>}a{/Control}12-01{Tab}')
    expect(field('Date')).toHaveProperty('value', '12-01')
    expect(field('Date').getAttribute('aria-invalid')).toBe('true')
    expect(slip().textContent).toContain('Not kept: No USD rate on 1 Dec')
    expect(stored.openReceipt).toMatchObject({ date: '2026-12-18' })
  })

  it('steps its date with Alt+[ and Alt+], and the list goes to its month', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    act(() => useList.setState({ month: '2026-09' }))
    await user.keyboard('{Alt>}[BracketLeft]{/Alt}')
    expect(field('Date')).toHaveProperty('value', '2026-12-17')
    expect(useList.getState().month).toBeUndefined()
    await user.keyboard('{Alt>}[BracketRight][BracketRight]{/Alt}')
    expect(field('Date')).toHaveProperty('value', '2026-12-19')
    expect(hasFocus(quickLine())).toBe(true)
    // The date for single lines is another one.
    expect(stored.settings).not.toHaveProperty('add-pane-date')
  })

  it('keeps a refused step in the date field with the reason, until a step is taken', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    receipts.changeReceiptHeader.mockRejectedValueOnce(new IntegrityError('No USD rate on 17 Dec'))
    await user.keyboard('{Alt>}[BracketLeft]{/Alt}')
    expect(field('Date')).toHaveProperty('value', '2026-12-17')
    expect(slip().textContent).toContain('Not kept: No USD rate on 17 Dec')
    await user.keyboard('{Alt>}[BracketRight]{/Alt}')
    expect(field('Date')).toHaveProperty('value', '2026-12-19')
    expect(slip().textContent).not.toContain('Not kept')
  })

  it('shows a step in the date field that has the keyboard, and leaving it does not undo it', async () => {
    const user = await startReceiptByKey()
    await user.keyboard('{Tab}{Alt>}[BracketLeft]{/Alt}')
    expect(field('Edit date')).toHaveProperty('value', '2026-12-17')
    expect(hasFocus(field('Edit date'))).toBe(true)
    await user.keyboard('{Tab}')
    expect(field('Date')).toHaveProperty('value', '2026-12-17')
  })

  it('brings the list to the month of a typed date', async () => {
    const user = await startReceiptByKey()
    act(() => useList.setState({ month: '2026-09' }))
    await user.keyboard('{Tab}{Control>}a{/Control}11-05{Tab}')
    expect(useList.getState().month).toBeUndefined()
  })

  it('takes a line with its own wallet while the wallet of the header is archived', async () => {
    stored.wallets = [...stored.wallets, wallet('old', 'Old', 0, { archived: 1 })]
    stored.openReceipt = { ...receiptOf('r1'), walletId: 'old' }
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    expect(box().getByText('Old')).toBeTruthy()
    await user.keyboard('{Enter}')
    expect(screen.getByText(/^Nothing saved. “Old” is archived/)).toBeTruthy()

    await user.keyboard(' $')
    expect(options()).not.toContain('Old')
    await user.keyboard('cash{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ walletId: 'cash', amount: 2000 }),
    )
  })

  it('checks the sum against the printed total as lines are added, changed and deleted', async () => {
    const user = await startReceiptByKey()
    const check = within(totalCheck())
    expect(check.getByText('no printed total')).toBeTruthy()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    expect(totalCheck().textContent).toContain('1 line, paid20.00')
    expect(check.getByText('no printed total')).toBeTruthy()

    await user.click(field('Printed total'))
    await user.keyboard('25{Enter}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalledWith({ printedTotal: 2500 })
    expect(check.getByText('5.00 missing')).toBeTruthy()

    await prefix(user, '3')
    await user.keyboard('bread 8{Enter}')
    expect(totalCheck().textContent).toContain('2 lines, paid28.00')
    expect(check.getByText('3.00 too much')).toBeTruthy()

    await user.click(within(receiptLines()[1]!).getAllByRole('gridcell')[4]!)
    await user.keyboard('5{Enter}')
    expect(check.getByText('matches')).toBeTruthy()

    act(() => within(receiptLines()[1]!).getAllByRole('gridcell')[4]!.focus())
    await prefix(user, 'x')
    expect(check.getByText('5.00 missing')).toBeTruthy()

    await prefix(user, 'r')
    expect(receipts.closeReceipt).toHaveBeenCalled()
    expect(screen.queryByRole('complementary', { name: 'Receipt' })).toBeNull()
  })

  it('spreads a typed discount over the lines, says so, and undoes it', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 30{Enter}bread 20{Enter}')
    await user.click(field('Discount'))
    await user.keyboard('12,5%{Enter}')

    expect(screen.getByText('12.5 % off 2 lines.')).toBeTruthy()
    expect(totalCheck().textContent).toContain('2 lines, paid43.75')
    expect(field('Discount')).toHaveProperty('value', '')
    expect(hasFocus(field('Edit printed total'))).toBe(true)
    expect(receiptLines()[0]!.textContent).toContain('26.25')
    expect(receiptLines()[0]!.textContent).toContain('was:30.00')
    expect(receipts.changeReceiptHeader).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(totalCheck().textContent).toContain('2 lines, paid50.00')
    expect(receiptLines()[0]!.textContent).not.toContain('was:')
  })

  it('takes a paid total as the discount', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 30{Enter}')
    await user.click(field('Discount'))
    await user.keyboard('25{Enter}')
    expect(screen.getByText('5.00 TMT off 1 line.')).toBeTruthy()
    expect(totalCheck().textContent).toContain('1 line, paid25.00')
  })

  it('brings the total check to a typed paid total, with a refund on the receipt', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 50{Enter}/taxi 12 !refund{Enter}')
    expect(totalCheck().textContent).toContain('2 lines, paid38.00')

    await user.click(field('Discount'))
    await user.keyboard('33{Enter}')

    expect(screen.getByText('5.00 TMT off 1 line.')).toBeTruthy()
    expect(totalCheck().textContent).toContain('2 lines, paid33.00')
    expect(receiptLines()[0]!.textContent).toContain('45.00')
    expect(receiptLines()[1]!.textContent).toContain('12.00')
  })

  it('keeps a refused discount in its field with the reason, until it is emptied', async () => {
    const user = await startReceiptByKey()
    await user.click(field('Discount'))
    await user.keyboard('10%{Enter}')
    expect(field('Discount')).toHaveProperty('value', '10%')
    expect(within(slip()).getByText('Not kept: no line to discount')).toBeTruthy()

    await user.click(field('Discount'))
    await user.keyboard('{Control>}a{/Control}ten{Enter}')
    expect(
      within(slip()).getByText('Not kept: not a percent or a paid total, such as 10%'),
    ).toBeTruthy()

    const calls = receipts.discountReceipt.mock.calls.length
    await user.click(field('Discount'))
    await user.keyboard('{Control>}a{/Control}{Backspace}{Enter}')
    expect(within(slip()).queryByText(/Not kept/)).toBeNull()
    expect(receipts.discountReceipt).toHaveBeenCalledTimes(calls)
  })

  it('tries a refused discount again on Enter, not when its field is only passed', async () => {
    const user = await startReceiptByKey()
    await user.click(field('Discount'))
    await user.keyboard('10%{Enter}')
    await prefix(user, '3')
    await user.keyboard('potato 30{Enter}')

    await user.click(field('Discount'))
    await user.keyboard('{Tab}')
    expect(totalCheck().textContent).toContain('1 line, paid30.00')
    await user.click(field('Discount'))
    await user.keyboard('{Enter}')
    expect(totalCheck().textContent).toContain('1 line, paid27.00')
  })

  it('leaves a value that was saved while its field was open and untouched', async () => {
    const user = await startReceiptByKey()
    await user.click(field('Printed total'))
    act(() => {
      stored.openReceipt = { ...stored.openReceipt!, printedTotal: 2700 }
      live.changed()
    })
    await user.click(field('Discount'))
    expect(field('Printed total')).toHaveProperty('value', '27.00')
  })
})

describe('repeating the last row', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
  })

  it('copies the last single row into one that takes only an amount, again and again', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(
      quickLine(),
      'potato 20 $card @wife #gift ^Ramadan_2026 shop:Ak_gaya date:2026-12-10 was:25 ;ripe{Enter}',
    )
    await user.keyboard('bre{Alt>}a{/Alt}')
    expect(hasFocus(screen.getByLabelText('Edit qty'))).toBe(true)
    expect(screen.getByLabelText('Edit qty')).toHaveProperty('value', '')
    expect(screen.getByText('not saved')).toBeTruthy()
    expect(addTransaction).toHaveBeenCalledTimes(1)

    await user.keyboard('{Tab}ll12{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith({
      date: '2026-12-10',
      walletId: 'card',
      amount: 1200,
      categoryId: 'taxi',
      itemId: 'potato',
      productId: null,
      personIds: ['wife'],
      eventId: 'ramadan',
      shopId: 'ak-gaya',
      tagIds: ['gift'],
      note: '',
      toFinish: false,
      priceBeforeDiscount: null,
      periodStart: null,
      periodEnd: null,
      originalAmount: null,
      originalCurrency: null,
      refund: false,
      rate: null,
    })
    expect(screen.queryByText('not saved')).toBeNull()
    expect(useGrid.getState().selected).toEqual({ rowId: 't2', col: 4 })
    expect(selectedCell().textContent).toBe('−12.00 TMT')
    expect(hasFocus(selectedCell())).toBe(true)

    await user.keyboard('{Alt>}a{/Alt}')
    await user.keyboard('{Tab}ll13{Enter}')
    expect(addTransaction).toHaveBeenCalledTimes(3)
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 1300, itemId: 'potato', date: '2026-12-10' }),
    )
    expect(quickLine()).toHaveProperty('value', 'bre')
  })

  it('keeps the amount being typed and repeats that row, on a single row and on a line', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    for (const add of [addTransaction, receipts.addReceiptLine]) {
      await user.click(quickLine())
      await user.keyboard('potato 20{Enter}')
      await user.keyboard('{Alt>}a{/Alt}')
      await user.keyboard('{Tab}ll12{Alt>}a{/Alt}')
      expect(hasFocus(screen.getByLabelText('Edit qty'))).toBe(true)
      expect(add).toHaveBeenCalledTimes(2)
      await user.keyboard('{Tab}ll13{Alt>}a{/Alt}')
      await user.keyboard('{Tab}ll14{Enter}')
      expect(add.mock.calls.map(([draft]) => (draft as { amount: number }).amount)).toEqual([
        2000, 1200, 1300, 1400,
      ])
      expect(screen.queryByText('not saved')).toBeNull()
      if (add === addTransaction) {
        await prefix(user, 'r')
      }
    }
  })

  it('copies the value being typed in the last row, as it is kept', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20{Enter}')
    await user.click(within(grid()).getAllByRole('gridcell')[0]!)
    await user.keyboard('{Enter}{Control>}a{/Control}bread{Alt>}a{/Alt}')
    expect(changeTransaction).toHaveBeenCalledWith('t1', { itemId: 'bread' })
    await user.keyboard('{Tab}ll12{Enter}')
    expect(addTransaction).toHaveBeenLastCalledWith(
      expect.objectContaining({ itemId: 'bread', amount: 1200 }),
    )
  })

  it('adds no row when the amount being typed is refused, which stays in its cell', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20{Enter}')
    await user.keyboard('{Alt>}a{/Alt}')
    await user.keyboard('{Tab}l1x{Alt>}a{/Alt}')
    expect(selectedCell().textContent).toContain('1x')
    expect(screen.getByText(/^Not kept:/)).toBeTruthy()
    expect(useEntered.getState().ids).toHaveLength(2)
    expect(addTransaction).toHaveBeenCalledTimes(1)
  })

  it('does nothing with no row to repeat, also on a receipt with no lines after single rows', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(quickLine())
    await user.keyboard('{Alt>}a{/Alt}')
    expect(useEntered.getState().ids).toEqual([])
    await user.keyboard('{Control>}a{/Control}potato 20{Enter}')
    await prefix(user, 'r')
    await user.keyboard('{Alt>}a{/Alt}')
    expect(useEntered.getState().ids).toEqual(['t1'])
  })

  it('copies the last line of the open receipt, without what that line dropped', async () => {
    const user = await startReceiptByKey()
    act(() => field('Tags').focus())
    await user.keyboard('#gift{Tab}@wife{Tab}')
    await prefix(user, '3')
    await user.keyboard('potato 20 $card #-gift{Enter}')
    await user.keyboard('{Alt>}a{/Alt}')
    expect(hasFocus(screen.getByLabelText('Edit qty'))).toBe(true)
    await user.keyboard('{Tab}ll12{Enter}')

    expect(addTransaction).not.toHaveBeenCalled()
    expect(receipts.addReceiptLine).toHaveBeenCalledTimes(2)
    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: 1200,
        itemId: 'potato',
        walletId: 'card',
        tagIds: [],
        personIds: ['wife'],
      }),
    )
    expect(receiptLines()).toHaveLength(2)
    expect(hasFocus(selectedCell())).toBe(true)
  })

  it('gives a repeated row what the header changes to, as the stored lines take it', async () => {
    const user = await startReceiptByKey()
    act(() => field('Tags').focus())
    await user.keyboard('#gift #home-ag{Tab}@wife{Tab}^Renovation{Tab}')
    await prefix(user, '3')
    await user.keyboard('potato 20 #-home-ag{Enter}')
    await user.keyboard('{Alt>}a{/Alt}{Escape}')

    act(() => field('Wallet').focus())
    await user.keyboard('{Control>}a{/Control}card{Tab}')
    await user.keyboard('{Control>}a{/Control}#home-ag #my_tag{Tab}')
    await user.keyboard('{Control>}a{/Control}@my_son{Tab}')
    await user.keyboard('{Control>}a{/Control}^Ramadan_2026{Tab}')
    act(() => selectedCell().focus())
    await user.keyboard('lll5{Enter}')

    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: 500,
        walletId: 'card',
        tagIds: ['my-tag'],
        personIds: ['my-son'],
        eventId: 'ramadan',
      }),
    )
  })

  it('loses the rate typed in an empty row when the header goes to a wallet of another currency', async () => {
    stored.wallets = [
      wallet('usd', 'Dollars', 0, { currency: 'USD' }),
      wallet('usd-2', 'Safe', 0, { currency: 'USD' }),
      wallet('eur', 'Euros', 0, { currency: 'EUR' }),
    ]
    const user = await startReceiptByKey()
    await user.keyboard('{Alt>}r{/Alt}')
    await user.keyboard('llllllllll{Enter}rate:19.5{Enter}')
    async function takeWallet(name: string) {
      act(() => field('Wallet').focus())
      await user.keyboard('{Control>}a{/Control}')
      await user.keyboard(name)
      await user.keyboard('{Tab}')
      act(() => selectedCell().focus())
    }

    await takeWallet('Safe')
    expect(selectedCell().textContent).toBe('rate:19.5')
    await takeWallet('Euros')
    expect(selectedCell().textContent).toBe('')

    await user.keyboard('hhhhhh{Enter}10{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 1000, walletId: 'eur', rate: null }),
    )
  })

  it('keeps the own wallet and event of a repeated row when the header changes', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20 $card ^Renovation{Enter}')
    await user.keyboard('{Alt>}a{/Alt}{Escape}')
    act(() => field('Event').focus())
    await user.keyboard('{Control>}a{/Control}^Ramadan_2026{Tab}')
    act(() => selectedCell().focus())
    await user.keyboard('lll5{Enter}')

    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 500, walletId: 'card', eventId: 'renovation' }),
    )
  })

  it('leaves a repeated row as it was when the header change is refused', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    await user.keyboard('{Alt>}a{/Alt}{Escape}')
    receipts.changeReceiptHeader.mockRejectedValueOnce(new IntegrityError('No USD rate'))
    act(() => field('Wallet').focus())
    await user.keyboard('{Control>}a{/Control}card{Tab}')
    act(() => selectedCell().focus())
    await user.keyboard('lll5{Enter}')

    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 500, walletId: 'cash' }),
    )
  })

  it('takes the header value being typed when the row is repeated', async () => {
    const user = await startReceiptByKey()
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    act(() => field('Wallet').focus())
    await user.keyboard('{Control>}a{/Control}card{Alt>}a{/Alt}')
    await user.keyboard('{Tab}ll5{Enter}')

    expect(receipts.changeReceiptHeader).toHaveBeenCalledWith({ walletId: 'card' })
    expect(receipts.addReceiptLine).toHaveBeenLastCalledWith(
      expect.objectContaining({ amount: 500, walletId: 'card' }),
    )
  })
})

const receiptOf = (id: string, extra: Partial<OpenReceipt> = {}): OpenReceipt => ({
  id,
  date: '2026-12-18',
  walletId: 'cash',
  shopId: 'ak-gaya',
  eventId: null,
  personIds: [],
  tagIds: [],
  note: '',
  printedTotal: null,
  ...extra,
})
const lineOf = (id: string, receiptId: string, position: number, extra = {}) =>
  entry(id, '2026-12-18', 'cash', -1000, { receiptId, position, shopId: 'ak-gaya', ...extra })
const todayCard = 'Today 18 December 2026'
const receiptRow = () => rowOf(todayCard, /Ak gaya/)
const listedRows = () =>
  within(day(todayCard))
    .getAllByRole('button')
    .map(({ id }) => id)
const isUnfolded = () => receiptRow().getAttribute('aria-expanded')
const closedReceipts = () =>
  within(screen.getByRole('list', { name: 'Closed receipts' })).getAllByRole('button')

describe('a saved receipt', () => {
  beforeEach(() => {
    scrollIntoView.mockReset()
    Element.prototype.scrollIntoView = scrollIntoView
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.receipts = { r1: receiptOf('r1') }
    stored.rows = [
      entry('taxi', '2026-12-18', 'cash', -500),
      lineOf('milk', 'r1', 1),
      lineOf('tea', 'r1', 2, { walletId: 'card' }),
      entry('bus', '2026-12-18', 'cash', -200),
    ]
  })

  it('is one row that folds and unfolds by keyboard, which passes over folded lines', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(receiptRow().textContent).toMatch(/Ak gaya\s*2 lines\s*−20.00 TMT/)
    await prefix(user, '1')
    await user.keyboard('j')
    expect(hasFocus(receiptRow())).toBe(true)
    expect(isUnfolded()).toBe('false')
    await user.keyboard('j')
    expect(chosen()).toEqual(['transaction-bus'])

    await user.keyboard('k{Enter}')
    expect(isUnfolded()).toBe('true')
    expect(hasFocus(receiptRow())).toBe(true)
    expect(listedRows()).toEqual([
      'transaction-taxi',
      'receipt-row-r1',
      'transaction-milk',
      'transaction-tea',
      'transaction-bus',
    ])
    await user.keyboard('j')
    expect(chosen()).toEqual(['transaction-milk'])
    await user.keyboard('{Enter}')
    expect(hasFocus(current())).toBe(true)
    await user.keyboard('hk{Enter}')
    expect(isUnfolded()).toBe('false')
  })

  it('shows the add pane while its row has the keyboard, and is not deleted by prefix x', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(rowOf(todayCard, /5.00/))
    expect(pane()).toBeTruthy()
    scrollIntoView.mockClear()
    await user.keyboard('j')
    expect(screen.queryByRole('region', { name: 'Transaction' })).toBeNull()
    expect(quickLine()).toBeTruthy()
    // The list stays where it is.
    expect(scrollIntoView).not.toHaveBeenCalled()
    await prefix(user, 'x')
    expect(deleteMany).not.toHaveBeenCalled()
    await user.click(receiptRow())
    expect(isUnfolded()).toBe('true')
  })

  it('counts only the lines of the chosen wallet, and does not show without any', async () => {
    stored.wallets = [...stored.wallets, wallet('empty', 'Empty', 0)]
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await pick(user, wallets(), /Card/)
    expect(receiptRow().textContent).toMatch(/1 line\s*−10.00/)
    await pick(user, wallets(), /Empty/)
    expect(screen.queryByRole('button', { name: /Ak gaya/ })).toBeNull()
  })

  it('unfolds for a line brought back by undo', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(receiptRow())
    await user.click(rowOf(todayCard, /Card/))
    await prefix(user, 'x')
    await user.click(receiptRow())
    expect(isUnfolded()).toBe('false')
    await prefix(user, 'u')
    expect(isUnfolded()).toBe('true')
    expect(listedRows()).toContain('transaction-tea')
  })

  it('unfolds while open for a line just entered or selected in the grid, and folds on closing', async () => {
    stored.openReceipt = stored.receipts.r1
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(receiptRow().textContent).toContain('2 lines, open')
    expect(isUnfolded()).toBe('true')
    await user.click(receiptRow())
    expect(isUnfolded()).toBe('false')
    await user.type(quickLine(), '7{Enter}')
    expect(isUnfolded()).toBe('true')

    await user.click(receiptRow())
    expect(isUnfolded()).toBe('false')
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    expect(isUnfolded()).toBe('true')

    await prefix(user, 'r')
    expect(isUnfolded()).toBe('false')
  })

  it('is a button above the grid once closed, which continues it', async () => {
    stored.receipts.r1 = receiptOf('r1', { printedTotal: 2500 })
    stored.openReceipt = stored.receipts.r1
    const user = userEvent.setup()
    render(<WithCommands />)
    expect(screen.queryByRole('list', { name: 'Closed receipts' })).toBeNull()
    await prefix(user, 'r')
    const [button] = closedReceipts()
    expect(button!.textContent).toMatch(/Ak gaya 2 lines · 20.00\s+5.00 missing/)
    expect(button!.tabIndex).toBe(0)

    await user.click(button!)
    expect(receipts.continueReceipt).toHaveBeenCalledWith('r1')
    expect(field('Shop')).toHaveProperty('value', 'Ak gaya')
    expect(receiptLines()).toHaveLength(2)
    expect(hasFocus(quickLine())).toBe(true)
    await user.keyboard('5{Enter}')
    expect(receiptLines()).toHaveLength(3)

    await prefix(user, 'r')
    expect(closedReceipts()).toHaveLength(1)
    await user.keyboard('{Alt>}c{/Alt}')
    expect(screen.queryByRole('list', { name: 'Closed receipts' })).toBeNull()
    expect(receiptRow()).toBeTruthy()
  })

  it('is named in the details of a line, from where it is continued in place of the open one', async () => {
    stored.receipts.r2 = receiptOf('r2', { shopId: 'bereket' })
    stored.rows!.push(lineOf('soap', 'r2', 1, { shopId: 'bereket' }))
    stored.openReceipt = stored.receipts.r2
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(rowOf(todayCard, /5.00/))
    expect(valueOf('Receipt').textContent).toBe('none')
    expect(within(pane()).queryByRole('button', { name: 'Continue receipt' })).toBeNull()

    await user.click(receiptRow())
    await user.click(rowOf(todayCard, /Card/))
    expect(valueOf('Receipt').textContent).toBe('Ak gaya · 2 lines · 20.00 TMT')
    await user.click(valueOf('Receipt'))
    await user.keyboard('{Enter}')
    expect(within(fields()).queryByRole('textbox')).toBeNull()

    await user.click(within(pane()).getByRole('button', { name: 'Continue receipt' }))
    expect(field('Shop')).toHaveProperty('value', 'Ak gaya')
    expect(hasFocus(quickLine())).toBe(true)
    await prefix(user, 'r')
    expect(closedReceipts().map((button) => button.textContent)).toEqual([
      expect.stringContaining('Bereket bazaar'),
      expect.stringContaining('Ak gaya'),
    ])
  })

  it('is continued from its row by the command', async () => {
    const user = userEvent.setup()
    render(
      <>
        <WithCommands />
        <CommandPalette />
      </>,
    )
    await prefix(user, '1')
    await user.keyboard('j{Meta>}k{/Meta}')
    await user.keyboard('continue{Enter}')
    expect(receipts.continueReceipt).toHaveBeenCalledWith('r1')
    expect(receiptLines()).toHaveLength(2)
    expect(hasFocus(quickLine())).toBe(true)
  })
})

function startWithPalette() {
  render(
    <>
      <WithCommands />
      <CommandPalette />
    </>,
  )
  return userEvent.setup()
}
async function offeredFor(user: ReturnType<typeof userEvent.setup>, words: string) {
  await user.keyboard(`{Meta>}k{/Meta}${words}`)
  const found = screen.queryAllByRole('option').map(({ textContent }) => textContent)
  await user.keyboard('{Escape}')
  return found
}
const run = (user: ReturnType<typeof userEvent.setup>, words: string) =>
  user.keyboard(`{Meta>}k{/Meta}${words}[Enter]`)

describe('moving a line out of and into a receipt', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.receipts = { r1: receiptOf('r1') }
    stored.openReceipt = stored.receipts.r1
    stored.rows = [
      entry('taxi', '2026-12-17', 'cash', -500),
      lineOf('milk', 'r1', 1),
      lineOf('tea', 'r1', 2, { walletId: 'card' }),
    ]
  })

  const takeOut = 'Transaction: take out of the receiptCtrl+B O'
  const putIn = 'Transaction: add to the open receiptCtrl+B P'

  it('is offered only where it can happen', async () => {
    const user = startWithPalette()
    expect(await offeredFor(user, 'the receipt')).toEqual([])
    expect(await offeredFor(user, 'open receipt')).toEqual([])
    await user.click(rowOf(todayCard, /Card/))
    expect(await offeredFor(user, 'out of the receipt')).toEqual([takeOut])
    expect(await offeredFor(user, 'open receipt')).toEqual([])
    await user.click(screen.getByRole('button', { name: /5.00/ }))
    expect(await offeredFor(user, 'out of the receipt')).toEqual([])
    expect(await offeredFor(user, 'open receipt')).toEqual([putIn])
    await prefix(user, 'r')
    await user.click(screen.getByRole('button', { name: /5.00/ }))
    expect(await offeredFor(user, 'open receipt')).toEqual([])
  })

  it('is not offered for a correction', async () => {
    stored.rows = [entry('missing', '2026-12-17', 'cash', -500, { categoryId: 'correction' })]
    const user = startWithPalette()
    await user.click(screen.getByRole('button', { name: /5.00/ }))
    expect(await offeredFor(user, 'open receipt')).toEqual([])
  })

  it('takes out the line chosen in the list, whose details stay, and undoes it', async () => {
    const user = startWithPalette()
    await user.click(rowOf(todayCard, /Card/))
    await run(user, 'take out')
    expect(receipts.takeOutOfReceipt).toHaveBeenCalledWith('tea')
    expect(valueOf('Receipt').textContent).toBe('none')
    expect(screen.getByText('Taken out of the receipt.')).toBeTruthy()

    act(() => useList.setState({ unfolded: { r1: false } }))
    await prefix(user, 'u')
    expect(isUnfolded()).toBe('true')
    expect(valueOf('Receipt').textContent).toContain('2 lines')
  })

  it('takes out the row selected in the grid, and goes on to the next one', async () => {
    const user = startWithPalette()
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await run(user, 'take out')
    expect(receipts.takeOutOfReceipt).toHaveBeenCalledWith('milk')
    expect(receiptLines()).toHaveLength(1)
    expect(selectedRow().dataset.row).toBe('tea')
  })

  it('adds the chosen transaction to the open receipt and undoes it', async () => {
    useEntered.setState({ ids: ['taxi'] })
    const user = startWithPalette()
    await user.click(screen.getByRole('button', { name: /5.00/ }))
    act(() => useList.setState({ unfolded: { r1: false } }))
    await run(user, 'open receipt')
    expect(receipts.addToReceipt).toHaveBeenCalledWith('taxi')
    expect(isUnfolded()).toBe('true')
    expect(valueOf('Receipt').textContent).toContain('3 lines')
    // It is a line now, and no single row of just entered.
    expect(useEntered.getState().ids).toEqual([])

    await prefix(user, 'u')
    expect(valueOf('Receipt').textContent).toBe('none')
    expect(useEntered.getState().ids).toEqual(['taxi'])
  })

  it('says why a move is refused, and why its undo is', async () => {
    const user = startWithPalette()
    await user.click(screen.getByRole('button', { name: /5.00/ }))
    receipts.addToReceipt.mockRejectedValueOnce(new IntegrityError('No USD rate on 18 Dec'))
    await run(user, 'open receipt')
    expect(screen.getByText('No USD rate on 18 Dec')).toBeTruthy()

    await run(user, 'open receipt')
    receipts.undoAddToReceipt.mockRejectedValueOnce(
      new IntegrityError('The line has changed since.'),
    )
    await prefix(user, 'u')
    expect(screen.getByText('Not undone. The line has changed since.')).toBeTruthy()
  })

  it.each([
    ['deleted', 'delete the row'],
    ['taken out', 'take out'],
  ])('keeps the slip when the only line is %s, for the next line', async (_, words) => {
    stored.rows = [lineOf('milk', 'r1', 1)]
    const user = startWithPalette()
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await run(user, words)
    expect(field('Edit shop name')).toHaveProperty('value', 'Ak gaya')
    expect(screen.getByText('No lines on this receipt yet')).toBeTruthy()

    await prefix(user, 'u')
    expect(receiptLines()).toHaveLength(1)
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await run(user, words)
    await prefix(user, '3')
    await user.keyboard('5{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenCalled()
    expect(receiptLines()).toHaveLength(1)
  })
})

/** The live query answers a moment after the write is done. */
const screenFollows = (open: OpenReceipt | undefined) =>
  act(() => {
    stored.openReceipt = open
    live.changed()
  })

/** Enter is waiting. Ends the write and lets the limit pass, with or without another answer. */
async function endsWithNothingSaved(finishWrite: () => void, answer?: () => void) {
  vi.useFakeTimers()
  finishWrite()
  await act(() => vi.advanceTimersByTimeAsync(900))
  answer?.()
  expect(quickLine()).toHaveProperty('readOnly', true)
  await act(() => vi.advanceTimersByTimeAsync(100))
  vi.useRealTimers()

  expect(screen.getByText(/^Nothing saved. The receipt did not open or close/)).toBeTruthy()
  expect(quickLine()).toHaveProperty('value', 'potato 20')
  expect(quickLine()).toHaveProperty('readOnly', false)
  // An answer after the limit saves nothing by itself.
  screenFollows(stored.receipts.r2)
  expect(receipts.addReceiptLine).not.toHaveBeenCalled()
  expect(addTransaction).not.toHaveBeenCalled()
}

describe('a line entered before the screen shows the receipt opened or closed', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.settings = { 'add-pane-date': '2026-12-15', 'add-pane-wallet': 'cash' }
    stored.receipts = {
      r1: receiptOf('r1', { walletId: 'cash' }),
      r2: receiptOf('r2', { walletId: 'card', date: '2026-12-17' }),
    }
  })

  it('is a single line after closing', async () => {
    stored.openReceipt = stored.receipts.r2
    receipts.closeReceipt.mockResolvedValue({ id: 'r2' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'r')
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', 'potato 20')

    screenFollows(undefined)
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    expect(addTransaction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ date: '2026-12-15', walletId: 'cash', shopId: null }),
    )
    await waitFor(() => expect(quickLine()).toHaveProperty('value', ''))
  })

  it('is the first line of a receipt just started', async () => {
    receipts.startReceipt.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'r')
    await user.keyboard('{Enter}')
    screenFollows({ ...receiptOf('', { shopId: null }), id: null })
    expect(addTransaction).not.toHaveBeenCalled()
    expect(receipts.addReceiptLine).toHaveBeenCalledOnce()
    await waitFor(() => expect(quickLine()).toHaveProperty('value', ''))
  })

  it('takes the header of the receipt continued, not of the one before', async () => {
    stored.openReceipt = stored.receipts.r1
    receipts.continueReceipt.mockResolvedValue({ id: 'r1' })
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => void continueReceipt('r2'))
    await user.keyboard('potato 20{Enter}')
    // An answer from before the write does not end the wait.
    screenFollows(stored.receipts.r1)
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('readOnly', true)

    screenFollows(stored.receipts.r2)
    expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ date: '2026-12-17', walletId: 'card' }),
    )
  })

  it('stays, and says why, when a receipt continued never shows', async () => {
    const continuing = Promise.withResolvers<undefined>()
    receipts.continueReceipt.mockReturnValue(continuing.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => void continueReceipt('r2'))
    await user.keyboard('potato 20{Enter}')
    await endsWithNothingSaved(() => continuing.resolve(undefined))
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenCalledOnce()
  })

  it('stays, and says why, when a receipt started never shows', async () => {
    const starting = Promise.withResolvers<void>()
    receipts.startReceipt.mockReturnValue(starting.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'r')
    await user.keyboard('{Enter}')
    await endsWithNothingSaved(() => starting.resolve())
  })

  it('stays, and says why, when another receipt shows instead', async () => {
    stored.openReceipt = stored.receipts.r1
    const continuing = Promise.withResolvers<{ id: string }>()
    receipts.continueReceipt.mockReturnValue(continuing.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => void continueReceipt('r2'))
    await user.keyboard('potato 20{Enter}')
    await endsWithNothingSaved(
      () => continuing.resolve({ id: 'r1' }),
      () => screenFollows(stored.receipts.r1),
    )
  })

  it('goes into the receipt that an undo opens again', async () => {
    stored.openReceipt = stored.receipts.r2
    stored.rows = [lineOf('milk', 'r2', 1)]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await prefix(user, 'x')
    await prefix(user, 'r')
    expect(dateButton()).toBeTruthy()
    restoreMany.mockResolvedValue('r2')
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'u')
    await user.keyboard('{Enter}')
    expect(addTransaction).not.toHaveBeenCalled()

    screenFollows(stored.receipts.r2)
    expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ date: '2026-12-17', walletId: 'card' }),
    )
  })

  it('stays, and says why, when the receipt that an undo opened never shows', async () => {
    stored.openReceipt = stored.receipts.r2
    stored.rows = [lineOf('milk', 'r2', 1)]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await prefix(user, 'x')
    await prefix(user, 'r')
    const undoing = Promise.withResolvers<string>()
    restoreMany.mockReturnValue(undoing.promise)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'u')
    await user.keyboard('{Enter}')
    await endsWithNothingSaved(() => undoing.resolve('r2'))
  })

  it('goes where the screen says when an undo leaves the receipt closed', async () => {
    stored.openReceipt = stored.receipts.r2
    stored.rows = [lineOf('milk', 'r2', 1)]
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await prefix(user, 'x')
    await prefix(user, 'r')
    restoreMany.mockResolvedValue(undefined)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'u')
    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledOnce()
  })

  it('stays in the quick line when the receipt could not be started', async () => {
    const starting = Promise.withResolvers<void>()
    receipts.startReceipt.mockReturnValue(starting.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'r')
    await user.keyboard('{Enter}')
    starting.reject(new IntegrityError('The wallet is gone.'))
    expect(await screen.findByText('The wallet is gone.')).toBeTruthy()
    expect(addTransaction).not.toHaveBeenCalled()
    expect(quickLine()).toHaveProperty('value', 'potato 20')

    await user.keyboard('{Enter}')
    expect(addTransaction).toHaveBeenCalledOnce()
  })
})

const unsaved = () => {
  const { ids, empty } = useEntered.getState()
  return ids.flatMap((id) => empty[id] ?? [])
}

describe('a row added before the screen shows the receipt opened or closed', () => {
  const single = entry('t0', '2026-12-18', 'cash', -900, { itemId: 'bread' })
  const milk = lineOf('milk', 'r2', 1, { itemId: 'potato', walletId: 'card' })

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.receipts = { r2: receiptOf('r2') }
    stored.rows = [single, milk]
    useEntered.setState({ ids: ['t0'] })
  })

  it('is empty on the receipt just started, and is a single one after closing', async () => {
    receipts.startReceipt.mockResolvedValue(undefined)
    receipts.closeReceipt.mockResolvedValue({ id: 'r2' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'r')
    await user.keyboard('{Alt>}r{/Alt}')
    screenFollows({ ...receiptOf('', { shopId: null }), id: null })
    await waitFor(() => expect(unsaved()).toMatchObject([{ onReceipt: true }]))
    expect(hasFocus(selectedCell())).toBe(true)

    await prefix(user, 'r')
    await user.keyboard('{Alt>}r{/Alt}')
    screenFollows(undefined)
    await waitFor(() => expect(unsaved()).toMatchObject([{ onReceipt: false }]))
    expect(hasFocus(selectedCell())).toBe(true)
  })

  it('repeats the last line of the receipt continued, and the last single row after closing', async () => {
    receipts.continueReceipt.mockResolvedValue(undefined)
    receipts.closeReceipt.mockResolvedValue({ id: 'r2' })
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => void continueReceipt('r2'))
    await user.keyboard('{Alt>}a{/Alt}')
    screenFollows(stored.receipts.r2)
    await waitFor(() =>
      expect(unsaved()).toMatchObject([{ onReceipt: true, itemId: 'potato', walletId: 'card' }]),
    )

    await prefix(user, 'r')
    await user.keyboard('{Alt>}a{/Alt}')
    screenFollows(undefined)
    await waitFor(() => expect(unsaved()).toMatchObject([{ onReceipt: false, itemId: 'bread' }]))
  })

  it('repeats nothing on a receipt just started, also not once it has a line', async () => {
    receipts.startReceipt.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'r')
    await user.keyboard('{Alt>}a{/Alt}')
    screenFollows({ ...receiptOf('', { shopId: null }), id: null })
    await prefix(user, '3')
    await user.keyboard('potato 20{Enter}')
    expect(receiptLines()).toHaveLength(1)
    expect(unsaved()).toEqual([])
  })

  it('is not added, and says why, when the receipt never shows', async () => {
    const starting = Promise.withResolvers<void>()
    receipts.startReceipt.mockReturnValue(starting.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'r')
    await user.keyboard('{Alt>}r{/Alt}')
    vi.useFakeTimers()
    starting.resolve()
    await act(() => vi.advanceTimersByTimeAsync(1000))
    vi.useRealTimers()
    expect(screen.getByText(/^Nothing saved. The receipt did not open or close/)).toBeTruthy()
    screenFollows({ ...receiptOf('', { shopId: null }), id: null })
    expect(unsaved()).toEqual([])
  })
})

/** Changes the field of the slip and leaves it with the prefix, as for typing a line. */
async function changeField(name: string, text: string, user = userEvent.setup()) {
  act(() => field(name).focus())
  await user.keyboard(`{Control>}a{/Control}${text}`)
  await prefix(user, '3')
  return user
}

describe('a line entered before the screen shows a change of the header', () => {
  const before = receiptOf('r1', { walletId: 'cash', tagIds: ['gift'] })
  const after = { ...before, walletId: 'card' }

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.openReceipt = before
    stored.rows = [lineOf('milk', 'r1', 1, { itemId: 'potato', tagIds: '["gift"]' })]
    receipts.changeReceiptHeader.mockResolvedValue(undefined)
  })

  it.each([
    ['Wallet', 'card', { walletId: 'card' }],
    ['Tags', '#home-ag', { tagIds: ['home-ag'] }],
    ['People', '@wife', { personIds: ['wife'] }],
    ['Event', '^Renovation', { eventId: 'renovation' }],
    ['Shop', 'Bereket bazaar', { shopId: 'bereket' }],
    ['Date', '2026-12-16', { date: '2026-12-16' }],
  ])('waits for the new %s', async (name, text, change) => {
    const writing = Promise.withResolvers<void>()
    receipts.changeReceiptHeader.mockReturnValue(writing.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await changeField(name, text, user)
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    await act(async () => {
      writing.resolve()
      await writing.promise
    })
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()

    screenFollows({ ...before, ...change })
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ amount: 2000, ...change }),
      ),
    )
  })

  it('waits for the last of several changes', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await changeField('Wallet', 'card', user)
    await changeField('Tags', '#home-ag', user)
    await user.keyboard('{Enter}')
    screenFollows(after)
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    screenFollows({ ...after, tagIds: ['home-ag'] })
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ walletId: 'card', tagIds: ['home-ag'] }),
      ),
    )
  })

  it('takes the header as it stays when the change is refused', async () => {
    const writing = Promise.withResolvers<void>()
    receipts.changeReceiptHeader.mockReturnValue(writing.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await changeField('Wallet', 'card', user)
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    writing.reject(new IntegrityError('No USD rate'))
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ walletId: 'cash' }),
      ),
    )
  })

  it('stays, and says why, when the change never shows', async () => {
    const writing = Promise.withResolvers<void>()
    receipts.changeReceiptHeader.mockReturnValue(writing.promise)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await changeField('Wallet', 'card', user)
    await user.keyboard('{Enter}')
    vi.useFakeTimers()
    writing.resolve()
    await act(() => vi.advanceTimersByTimeAsync(1000))
    vi.useRealTimers()
    expect(screen.getByText(/^Nothing saved. The change of the receipt did not show/)).toBeTruthy()
    expect(quickLine()).toHaveProperty('value', 'potato 20')
    screenFollows(after)
    expect(receipts.addReceiptLine).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')
    expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ walletId: 'card' }),
    )
  })

  it('is a single line when the receipt closes right after the change', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await changeField('Wallet', 'card', user)
    await prefix(user, 'r')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(addTransaction).toHaveBeenCalledOnce())
  })

  it.each([
    ['empty', 'r', { itemId: null }],
    ['repeated', 'a', { itemId: 'potato' }],
  ])('has the new wallet and tags from an %s row too', async (_, key, own) => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await changeField('Wallet', 'card', user)
    await changeField('Tags', '#home-ag', user)
    await user.keyboard(`{Alt>}${key}{/Alt}`)
    await waitFor(() => expect(hasFocus(quickLine())).toBe(false))
    await user.keyboard(key === 'r' ? 'llll' : '{Tab}ll')
    await user.keyboard('5{Enter}')
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ amount: 500, walletId: 'card', tagIds: ['home-ag'], ...own }),
      ),
    )
  })

  it('has the last wallet when it was changed twice', async () => {
    stored.wallets = [...stored.wallets, wallet('home', 'Home', 0)]
    const user = userEvent.setup()
    render(<WithCommands />)
    await changeField('Wallet', 'card', user)
    await changeField('Wallet', 'home', user)
    await user.keyboard('{Alt>}a{/Alt}')
    await waitFor(() => expect(hasFocus(quickLine())).toBe(false))
    await user.keyboard('{Tab}ll5{Enter}')
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ walletId: 'home' }),
      ),
    )
  })
})

describe('a step of the date before the screen shows the receipt opened or closed', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    usePaneStore.setState({ active: undefined, activeNumber: undefined, pending: undefined })
    stored.settings = { 'add-pane-date': '2026-12-15' }
    stored.receipts = { r2: receiptOf('r2', { date: '2026-12-10' }) }
    stored.rows = [lineOf('milk', 'r2', 1)]
  })

  it('moves the date of the receipt just started, by every press', async () => {
    receipts.startReceipt.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'r')
    await user.keyboard('{Alt>}[[[[{/Alt}')
    screenFollows({ ...receiptOf('', { date: '2026-12-15' }), id: null })
    await waitFor(() => expect(stored.openReceipt?.date).toBe('2026-12-13'))
    expect(stored.settings['add-pane-date']).toBe('2026-12-15')
  })

  it('moves the date of the receipt continued', async () => {
    receipts.continueReceipt.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => void continueReceipt('r2'))
    await user.keyboard('{Alt>}]{/Alt}')
    screenFollows(stored.receipts.r2)
    await waitFor(() => expect(stored.openReceipt?.date).toBe('2026-12-11'))
    expect(stored.settings['add-pane-date']).toBe('2026-12-15')
  })

  it('moves the date for single lines after closing, not that of the receipt', async () => {
    stored.openReceipt = stored.receipts.r2
    receipts.closeReceipt.mockResolvedValue({ id: 'r2' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await prefix(user, 'r')
    await user.keyboard('{Alt>}]{/Alt}')
    screenFollows(undefined)
    await waitFor(() => expect(stored.settings['add-pane-date']).toBe('2026-12-16'))
    expect(receipts.stepReceiptDate).not.toHaveBeenCalled()
  })

  it('goes before a line entered after it', async () => {
    receipts.startReceipt.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), 'potato 20')
    await prefix(user, 'r')
    await user.keyboard('{Alt>}[[{/Alt}{Enter}')
    screenFollows({ ...receiptOf('', { date: '2026-12-15' }), id: null })
    await waitFor(() =>
      expect(receipts.addReceiptLine).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ date: '2026-12-14' }),
      ),
    )
  })
})

const offer = () => screen.queryByRole('button', { name: /^Back up now/ })

const closeAddPane = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'Back to the list' }))

async function visitWithARow() {
  stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' })]
  useEntered.setState({ ids: ['a'] })
  const user = userEvent.setup()
  const view = render(<WithCommands />)
  await prefix(user, '2')
  return { user, ...view }
}

function visitOnAReceipt() {
  const open = receiptOf('r')
  stored.openReceipt = open
  stored.receipts = { r: open }
  stored.rows = [lineOf('a', 'r', 1, { categoryId: 'taxi' })]
  const user = userEvent.setup()
  return { user, ...render(<WithCommands />) }
}

async function takeOutLine(user: ReturnType<typeof userEvent.setup>) {
  render(<CommandPalette />)
  await run(user, 'out of the receipt')
}

describe('the backup offer on leaving the entering place', () => {
  it('comes when the add pane is closed after a line was entered', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    expect(offer()).toBeNull()

    await closeAddPane(user)

    expect(await screen.findByText('No backup in the last day.')).toBeTruthy()
    expect(offer()).toBeTruthy()
  })

  it('comes on going to another page', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('does not come for rows of data that a restore has replaced', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    // What the app shell does after a restore: it forgets what was just entered, then starts the page over.
    act(() => forgetEntered())
    unmount()
    // Leaving is noticed a moment later.
    await act(() => Promise.resolve())

    expect(readLastBackup).not.toHaveBeenCalled()
    expect(undoNow()).toBeUndefined()
  })

  it('asks once for one visit, and not again until something else is entered', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await closeAddPane(user)
    await waitFor(() => expect(offer()).toBeTruthy())
    act(() => useUndoStore.setState({ message: undefined }))

    await closeAddPane(user)
    unmount()

    expect(readLastBackup).toHaveBeenCalledOnce()
    expect(undoNow()).toBeUndefined()
  })

  it('does not come when nothing was added or changed', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<WithCommands />)
    await user.click(quickLine())
    await closeAddPane(user)
    unmount()

    expect(undoNow()).toBeUndefined()
  })

  it('does not come when the last backup is from today', async () => {
    readLastBackup.mockResolvedValue('2026-12-18T08:00:00.000Z')
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    await closeAddPane(user)

    await waitFor(() => expect(readLastBackup).toHaveBeenCalled())
    expect(offer()).toBeNull()
  })

  it('takes the place of an Undo message, and its button makes the backup', async () => {
    // A backup is made for the profile that the tab has open.
    setTabProfile({ id: 'real', file: 'real.db' })
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.type(quickLine(), '/taxi 20{Enter}')
    act(() => showMessage('Deleted.', () => Promise.resolve()))

    await closeAddPane(user)
    // With no key on it, as the key is Undo's.
    const button = await screen.findByRole('button', { name: 'Back up now' })
    await prefix(user, 'u')
    expect(saveLastBackup).not.toHaveBeenCalled()
    await user.click(button)

    expect(screen.queryByText('Deleted.')).toBeNull()
    await waitFor(() => expect(saveLastBackup).toHaveBeenCalled())
    expect(downloadFile).toHaveBeenCalledOnce()
  })

  it('comes after a cell of a saved row is changed', async () => {
    const { user, unmount } = await visitWithARow()

    await user.keyboard('{Enter}potato{Enter}')
    expect(changeTransaction).toHaveBeenCalled()
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('does not come when a cell is left as it was', async () => {
    const { user, unmount } = await visitWithARow()

    await user.keyboard('{Enter}{Enter}')
    unmount()

    expect(undoNow()).toBeUndefined()
  })

  it('does not come when the change of a cell is refused', async () => {
    changeTransaction.mockRejectedValue(new IntegrityError('Not this one.'))
    const { user, unmount } = await visitWithARow()

    await user.keyboard('{Enter}potato{Enter}')
    expect(await screen.findByText(/Not this one/)).toBeTruthy()
    unmount()

    expect(undoNow()).toBeUndefined()
  })

  it('comes when the add pane is closed before the change of a cell is stored', async () => {
    const storing = Promise.withResolvers<void>()
    changeTransaction.mockReturnValue(storing.promise)
    const { user } = await visitWithARow()

    await user.keyboard('{Enter}potato{Enter}')
    await closeAddPane(user)
    act(() => storing.resolve())

    await waitFor(() => expect(offer()).toBeTruthy())
  })

  it('does not come after an edit in the details pane', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' })]
    Element.prototype.scrollIntoView = vi.fn()
    const user = userEvent.setup()
    const { unmount } = render(<TransactionsPage />)
    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    act(() =>
      within(screen.getByRole('grid', { name: 'Fields' }))
        .getAllByRole('gridcell')[4]!
        .focus(),
    )

    await user.keyboard('{Enter}{Control>}a{/Control}25{Enter}')
    expect(changeTransaction).toHaveBeenCalled()
    unmount()

    expect(undoNow()).toBeUndefined()
  })

  it('counts an empty row once it is saved, and not before', async () => {
    useEntered.setState({
      ids: ['e'],
      empty: { e: { ...twoPacks, amount: null, categoryId: null, note: '' } },
    })
    const user = userEvent.setup()
    render(<WithCommands />)
    act(() => within(grid()).getAllByRole('gridcell')[1]!.focus())
    await user.keyboard('{Enter}{Control>}a{/Control}3 pack{Enter}')
    await closeAddPane(user)
    expect(readLastBackup).not.toHaveBeenCalled()

    act(() => within(grid()).getAllByRole('gridcell')[2]!.focus())
    await user.keyboard('ll{Enter}3{Enter}')
    expect(addTransaction).toHaveBeenCalled()
    await closeAddPane(user)

    await waitFor(() => expect(offer()).toBeTruthy())
  })

  it('comes after a transfer in just entered is changed', async () => {
    stored.categories = [...stored.categories, category('transfer', 'Transfer', { kind: null })]
    const user = userEvent.setup()
    const { unmount } = render(<WithCommands />)
    await user.type(quickLine(), '$cash > $card 520{Enter}')
    await closeAddPane(user)
    await waitFor(() => expect(offer()).toBeTruthy())
    act(() => useUndoStore.setState({ message: undefined }))

    await prefix(user, '2')
    await user.keyboard('{Enter}530{Tab}')
    expect(changeTransfer).toHaveBeenCalled()
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('comes after the header of a receipt is changed, as its lines take it', async () => {
    const { user, unmount } = visitOnAReceipt()

    act(() => screen.getByLabelText('Date').focus())
    await user.keyboard('{Control>}a{/Control}12-10{Tab}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalled()
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('does not come after the printed total, which changes no line', async () => {
    const { user, unmount } = visitOnAReceipt()

    act(() => screen.getByLabelText('Printed total').focus())
    await user.keyboard('25{Tab}')
    expect(receipts.changeReceiptHeader).toHaveBeenCalled()
    unmount()

    expect(undoNow()).toBeUndefined()
  })

  it('comes after the date of a receipt is stepped by key', async () => {
    const { user, unmount } = visitOnAReceipt()

    await user.keyboard('{Alt>}[[{/Alt}')
    await waitFor(() => expect(receipts.stepReceiptDate).toHaveBeenCalled())
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('comes after a line is taken out of the receipt in the grid', async () => {
    const { user, unmount } = visitOnAReceipt()

    await user.click(within(receiptLines()[0]!).getAllByRole('gridcell')[0]!)
    await takeOutLine(user)
    expect(receipts.takeOutOfReceipt).toHaveBeenCalledWith('a')
    act(() => useUndoStore.setState({ message: undefined }))
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })

  it('does not come after a line is taken out from the list', async () => {
    const { user, unmount } = visitOnAReceipt()

    await user.click(rowOf('Today 18 December 2026', /Taxi/))
    await takeOutLine(user)
    expect(receipts.takeOutOfReceipt).toHaveBeenCalledWith('a')
    act(() => useUndoStore.setState({ message: undefined }))
    unmount()
    // Leaving is noticed a moment later.
    await act(() => Promise.resolve())

    expect(readLastBackup).not.toHaveBeenCalled()
  })

  it('comes after a discount is spread over the lines', async () => {
    const { user, unmount } = visitOnAReceipt()
    receipts.discountReceipt.mockResolvedValue({
      before: [{ amount: -1000 }],
      after: [{ amount: -900 }],
    })

    act(() => screen.getByLabelText('Discount').focus())
    await user.keyboard('10%{Tab}')
    await waitFor(() => expect(receipts.discountReceipt).toHaveBeenCalled())
    act(() => useUndoStore.setState({ message: undefined }))
    unmount()

    await waitFor(() => expect(undoNow()?.label).toBe('Back up now'))
  })
})

describe('prefix v', () => {
  it('puts the keyboard in the wallet shown, also from the add pane', async () => {
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.keyboard('{Control>}b{/Control}v')
    expect(hasFocus(wallets())).toBe(true)
    await user.keyboard('{Control>}b{/Control}2{Control>}b{/Control}v')
    expect(hasFocus(wallets())).toBe(true)
  })
})

const severalOthers = (start: string) =>
  `several categories: ${start}expense/Other, ${start}income/Other, ${start}Food/Other`
const categoryCell = () => within(grid()).getAllByRole('gridcell')[columnAt('Category')]!

describe('categories of one name', () => {
  beforeEach(() => {
    stored.categories = [
      category('taxi', 'Taxi'),
      category('food', 'Food'),
      category('out', 'Other'),
      category('in', 'Other', { kind: 'income' }),
      category('of-food', 'Other', { parentId: 'food' }),
    ]
  })
  it.each([
    ['', '/expense/Other', 'out'],
    ['{ArrowDown}', '/income/Other', 'in'],
    ['{ArrowDown}{ArrowDown}', '/Food/Other', 'of-food'],
  ])(
    'gives the one picked by the arrows %j in the quick line, as %s',
    async (arrows, written, id) => {
      const user = userEvent.setup()
      render(<TransactionsPage />)
      await user.type(quickLine(), '/other')
      expect(options()).toEqual(['Other expense', 'Other income', 'Other Food'])
      await user.keyboard(arrows + '{Tab}')
      expect(quickLine().value).toBe(`${written} `)

      await user.keyboard('50 #gift ; a note{Enter}')

      expect(addTransaction).toHaveBeenCalledExactlyOnceWith(
        // The database gives the amount the sign of the category's kind.
        expect.objectContaining({ categoryId: id, amount: 5000 }),
      )
    },
  )

  it('saves nothing for the name alone in the quick line, and says that several have it', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/other 40{Enter}')

    expect(addTransaction).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(
      `/other: ${severalOthers('/')} · Nothing saved`,
    )
  })

  it('gives the one picked in a cell of the grid, shows the path before Enter keeps it, and refuses the name alone', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(quickLine(), '/taxi 20{Enter}')

    await user.click(categoryCell())
    await user.keyboard('{Enter}{Control>}a{/Control}other{ArrowDown}{ArrowDown}{Tab}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { categoryId: 'of-food' })

    await user.click(categoryCell())
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText<HTMLInputElement>('Edit category').value).toBe('Food/Other')
    await user.keyboard('{Control>}a{/Control}other{Enter}')
    expect(screen.getByLabelText<HTMLInputElement>('Edit category').value).toBe('expense/Other')
    await user.keyboard('{Enter}')
    expect(changeTransaction).toHaveBeenLastCalledWith('t1', { categoryId: 'out' })

    await user.click(categoryCell())
    await user.keyboard('{Enter}{Control>}a{/Control}other{Escape}{Enter}')
    expect(changeTransaction).toHaveBeenCalledTimes(2)
    expect(screen.getByText(`Not kept: ${severalOthers('')}`)).toBeTruthy()
  })

  it('shows the parent beside the name in the grid and the list, and only the name of one with no parent', async () => {
    const user = userEvent.setup()
    render(<TransactionsPage />)
    await user.type(
      quickLine(),
      '/Food/Other 50{Enter}/income/Other 70{Enter}potato 5 /Food/Other{Enter}',
    )

    expect(gridTexts().map((cells) => cells[columnAt('Category')])).toEqual([
      'Other · Food',
      'Other',
      'Other · Food',
    ])
    const rows = within(day('Today 18 December 2026')).getAllByRole('button')
    expect(rows.map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining('Other · Food'),
      expect.stringMatching(/^Other(?! · )/),
      expect.stringContaining('PotatoOther · Food'),
    ])
  })

  it('gives the one picked in the details', async () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' })]
    const user = userEvent.setup()
    render(<WithCommands />)
    await choose(user, /Taxi/)
    await user.click(valueOf('Category'))
    await user.keyboard('{Enter}{Control>}a{/Control}other{ArrowDown}{Tab}')

    expect(changeTransaction).toHaveBeenLastCalledWith('a', { categoryId: 'in' })
  })
})

/** The cell being edited. */
const gridEditor = () => within(grid()).getByRole<HTMLInputElement>('textbox')

const answerAll = () =>
  act(() => {
    stored.unread.clear()
    live.changed()
  })

describe('what is not read yet', () => {
  it('is not drawn as no entered rows and no money out', () => {
    stored.rows = [entry('a', '2026-12-18', 'cash', -2000, { categoryId: 'taxi' })]
    useEntered.setState({ ids: ['a'] })
    stored.unread.add('entered')
    render(<TransactionsPage />)

    expect(screen.queryByText('Nothing entered yet')).toBeNull()
    expect(screen.queryByRole('grid', { name: 'Just entered' })).toBeNull()
    expect(dateButton()).toBeTruthy()
    expect(screen.queryByText(/\d entered/)).toBeNull()

    answerAll()
    expect(grid()).toBeTruthy()
    expect(screen.getByText('1 entered · 20.00 TMT out')).toBeTruthy()
  })

  it.each(['lines', 'receipt before'] as const)(
    'is not drawn as a receipt with no lines (%s)',
    (unread) => {
      const open = receiptOf('r', { printedTotal: 1000 })
      stored.openReceipt = open
      stored.receipts = { r: open }
      stored.rows = [lineOf('a', 'r', 1, { categoryId: 'taxi' })]
      stored.unread.add(unread)
      render(<TransactionsPage />)

      expect(screen.queryByText('No lines on this receipt yet')).toBeNull()
      expect(screen.queryByRole('grid', { name: 'Just entered' })).toBeNull()
      expect(totalCheck().textContent).not.toMatch(/paid|missing|matches/)

      answerAll()
      expect(grid()).toBeTruthy()
      expect(totalCheck().textContent).toContain('1 line, paid10.00')
      expect(totalCheck().textContent).toContain('matches')
    },
  )

  it('takes no row or typed text away when the first line gives a receipt its id', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const user = await startReceiptByKey()
    stored.unread.add('lines')
    await user.keyboard('{Alt>}r{/Alt}{Enter}potato{Tab}lll{Enter}25{Tab}')
    expect(receipts.addReceiptLine).toHaveBeenCalledOnce()
    await user.keyboard('{Enter}tax')

    const typedIn = gridEditor()
    expect(typedIn.value).toBe('tax')
    expect(hasFocus(typedIn)).toBe(true)
    expect(receiptLines()).toHaveLength(1)
    expect(receiptLines()[0]!.textContent).toContain('Potato')
    expect(totalCheck().textContent).toContain('0 lines, paid0.00')

    answerAll()
    expect(gridEditor()).toBe(typedIn)
    expect(typedIn.value).toBe('tax')
    expect(hasFocus(typedIn)).toBe(true)
    expect(receiptLines()).toHaveLength(1)
    expect(totalCheck().textContent).toContain('1 line, paid25.00')
  })

  it('is not drawn as no receipt in the details of a line', async () => {
    stored.receipts = { r1: receiptOf('r1') }
    stored.rows = [lineOf('milk', 'r1', 1, { categoryId: 'taxi' })]
    stored.unread.add('receipts')
    const user = userEvent.setup()
    render(<WithCommands />)
    await user.click(receiptRow())
    await choose(user, /Taxi/)

    expect(valueOf('Receipt').textContent).toBe('')

    answerAll()
    expect(valueOf('Receipt').textContent).toBe('Ak gaya · 1 line · 10.00 TMT')
  })
})
