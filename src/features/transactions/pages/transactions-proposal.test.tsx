import {
  changed,
  hasFocus,
  held,
  letProposalBeSeen,
  open,
  prefix,
  rightPane,
  row,
  shownDetails,
  stored,
  tearDownPage,
  type User,
} from './search-page-setup'
import { setUpEntering } from './scan-page-setup'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { changeMany, deleteMany } from '@/db/many-transactions'
import { resolveNewNames, type WithNewNames } from '@/db/new-names'
import {
  addReceiptLine,
  addToReceipt,
  changeReceiptHeader,
  closeReceipt,
  continueReceipt,
  discountReceipt,
  startReceipt,
  stepReceiptDate,
  takeOutOfReceipt,
} from '@/db/receipts'
import { acceptProposal, readScanLists } from '@/db/proposals'
import { changeSetting, saveSetting } from '@/db/settings'
import { addTransaction, changeTransaction } from '@/db/transactions'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import type { PrintedLine, Reading } from '@/shared/receipt-reading/reading'
import { gridFields, type GridField } from '../logic/cell-value'
import type { EarlierLine } from '../logic/proposal'
import type { OpenReceipt } from '../logic/slip'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { openProposal, useScanQueue, type Scan } from '../stores/scan-queue'
import { startPaneOnceShown, usePaneStore } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { selectCell } from '../utils/grid-selection'
import { showNextProposal } from '../utils/show-proposal'
import { dropUnsavedWork } from '@/shared/profile/unsaved-work'
import { useUndoStore } from '@/shared/undo/undo-store'

/** Every function that stores a transaction, a receipt or a setting. */
const writes = {
  addTransaction,
  changeTransaction,
  saveSetting,
  changeSetting,
  startReceipt,
  closeReceipt,
  continueReceipt,
  changeReceiptHeader,
  stepReceiptDate,
  addReceiptLine,
  discountReceipt,
  takeOutOfReceipt,
  addToReceipt,
  deleteMany,
  changeMany,
  acceptProposal,
}

const acceptedId = 'a-b-c-d-e'

/** The names made at once, with their list. */
let made: string[]
/** What making a name waits for. */
let wait: Promise<void> | undefined

/** As the real one: an item, a shop and so on get their real id where the stand-in stands. */
async function makeNames<Draft extends object>({ newNames, ...change }: WithNewNames & Draft) {
  if (!newNames) {
    return change
  }
  await wait
  let written = JSON.stringify(change)
  for (const { list: of, name, id } of newNames) {
    if (of !== 'item' && of !== 'shop') {
      throw new Error(`No test makes a new ${of}`)
    }
    if (stored[of].every((one) => one.name !== name)) {
      stored[of] = [...stored[of], { id: `made-${name}`, name }]
      made.push(`${of} ${name}`)
    }
    written = written.split(`"${id}"`).join(`"made-${name}"`)
  }
  changed.tell()
  return JSON.parse(written) as object
}

beforeEach(() => {
  setUpEntering()
  stored.settings = { 'add-pane-date': '2026-12-17' }
  stored.item = [
    { id: 'milk', name: 'Milk' },
    { id: 'bread', name: 'Bread' },
  ]
  stored.shop = [{ id: 'ak-gaya', name: 'Ak gaya' }]
  stored.person = [{ id: 'wife', name: 'Wife' }]
  stored.units = [
    { id: 'kg', name: 'kg' },
    { id: 'unit-pack', name: 'pack' },
  ]
  made = []
  wait = undefined
  vi.mocked(resolveNewNames).mockImplementation(makeNames)
  for (const write of Object.values(writes)) {
    vi.mocked(write).mockClear()
  }
  vi.mocked(readScanLists).mockImplementation(() =>
    Promise.resolve({
      items: stored.item.map((item) => ({ ...item, parentId: null })),
      shops: stored.shop,
      products: [],
      categories: [
        {
          id: 'food',
          name: 'Food',
          kind: 'expense' as const,
          parentId: null,
          icon: 'car',
          color: 'blue',
          archived: 0,
        },
      ],
      units: [
        { id: 'kg', name: 'kg' },
        { id: 'unit-pack', name: 'pack' },
      ],
    }),
  )
  // As the real one, whose receipt is then the open one.
  vi.mocked(acceptProposal).mockImplementation(() => {
    stored.openReceipt = [{ ...receipt, id: acceptedId, personIds: '[]', tagIds: '[]' }]
    stored.receiptLines = [row('a', '2026-12-15', 'line', { receiptId: acceptedId, position: 1 })]
    changed.tell()
    return Promise.resolve(acceptedId)
  })
})
afterEach(tearDownPage)

const line = (
  printed_text: string,
  amount: string,
  extra: Partial<PrintedLine> = {},
): PrintedLine => ({
  printed_text,
  quantity: null,
  unit: null,
  size: null,
  unit_price: null,
  amount,
  discount: null,
  price_before_discount: null,
  unsure: [],
  suggestion: null,
  ...extra,
})

const suggested = (item: string) => ({ item, product: null, category: 'Food' })

const reading = (extra: Partial<Reading> = {}): Reading => ({
  shop: 'AK GAYA',
  date: '2026-12-15',
  total: '35.00',
  lines: [
    line('SUT 1L', '12.00', { suggestion: suggested('Milk'), quantity: '1', unit: 'kg' }),
    line('COREK_AK', '23.00'),
  ],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
  ...extra,
})

const chosen = { id: 'one', files: [], top: { date: '2026-12-17', walletId: 'cash' } }
const running: Scan = { ...chosen, state: 'running', startedAt: 0 }
const failed: Scan = { ...chosen, state: 'failed', reason: 'No answer.' }

function startShowing(extra: Partial<Reading> = {}) {
  // As the start of a scan does.
  startPaneOnceShown(2)
  useScanQueue.setState({
    queue: [{ ...chosen, state: 'ready', startedAt: 0, reading: reading(extra) }],
  })
  return showNextProposal()
}

async function show(extra?: Partial<Reading>) {
  await act(() => startShowing(extra))
  letProposalBeSeen()
}

/** The page with a proposal open, as when a scan has just ended. */
async function scanned(extra: Partial<Reading> = {}) {
  const { user, router } = await open()
  await show(extra)
  return { user, router }
}

const proposal = () => openProposal(useScanQueue.getState())!
const add = () => within(screen.getByRole('region', { name: 'Add' }))
const grid = () => screen.queryByRole('grid', { name: 'Proposed rows' })
const quickLine = () => screen.queryByRole('textbox', { name: 'Quick line' })
const field = (name: string) => add().getByRole<HTMLInputElement>('textbox', { name })
/** The lines that say why a row needs a look are rows of the table too. */
const gridRows = () =>
  within(grid()!)
    .getAllByRole('row')
    .filter(({ dataset }) => dataset.row)
const cellAt = (at: number, of: GridField) =>
  within(gridRows()[at]!).getAllByRole('gridcell')[gridFields.indexOf(of)]!
const textAt = (at: number, of: GridField) => cellAt(at, of).textContent
const usable = () => usableCommands(useCommandStore.getState().groups).map(({ id }) => id)

function expectNothingWritten() {
  for (const [name, write] of Object.entries(writes)) {
    expect(write, name).not.toHaveBeenCalled()
  }
  expect(sessionStorage).toHaveLength(0)
}

/** Clears the cell with the keyboard and types in it. */
const retype = (user: User, typed: string) => user.keyboard(['{Backspace}', typed].join(''))

describe('a proposal', () => {
  it('shows in the add pane with the cursor on the item of the first row, and no quick line', async () => {
    await scanned()

    expect(add().getByText('Proposal, nothing saved yet')).toBeTruthy()
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
    expect(field('Shop').value).toBe('Ak gaya')
    expect(field('Date').value).toBe('2026-12-15')
    expect(field('Wallet').value).toBe('Cash')
    expect(field('Printed total').value).toBe('35.00')
    expect(add().queryByRole('textbox', { name: 'Discount' })).toBeNull()
    expect(textAt(0, 'item')).toBe('Milk')
    expect(textAt(0, 'qty')).toBe('1')
    expect(textAt(0, 'amount')).toBe('12.00 TMT')
    expect(textAt(0, 'category')).toBe('Food')
    expect(textAt(1, 'item')).toBe('Create “COREK AK”')
    expect(within(grid()!).queryByText('not saved')).toBeNull()
    expect(quickLine()).toBeNull()
    expectNothingWritten()
  })

  it('shows a shop that waits for Accept as one to create', async () => {
    const { user } = await scanned({ shop: 'Yimpaş' })
    expect(field('Shop').value).toBe('Create “Yimpaş”')

    await user.click(field('Shop'))
    await user.keyboard('{Enter}')

    expect(proposal().header.newNames).toMatchObject([{ name: 'Yimpaş' }])
    expect(made).toEqual([])
  })

  it('has the cursor in the header when no line was read', async () => {
    await scanned({ lines: [] })
    expect(add().getByText('No rows in this proposal')).toBeTruthy()
    expect(hasFocus(screen.getByRole('textbox', { name: 'Edit shop name' }))).toBe(true)
  })
})

describe('editing a proposal writes nothing', () => {
  it('in any cell of a row with an amount', async () => {
    const { user } = await scanned()

    await retype(user, 'Bread{Enter}')
    await waitFor(() => expect(textAt(0, 'item')).toBe('Bread'))
    await user.keyboard('k{ArrowRight}')
    await retype(user, '2{Tab}{Backspace}pack{Enter}')
    await waitFor(() => expect(textAt(0, 'unit')).toBe('pack'))
    await user.keyboard('k{ArrowRight}{ArrowRight}')
    await retype(
      user,
      '15{Tab}{Backspace}Food{Tab}{Backspace}@Wife{Tab}{ArrowRight}{ArrowRight}{Backspace}guests{Tab}{Backspace}was:20 ?{Enter}',
    )

    await waitFor(() =>
      expect(proposal().rows[0]).toMatchObject({
        printedText: 'SUT 1L',
        itemId: 'bread',
        quantity: 2000,
        unitId: 'unit-pack',
        amount: 1500,
        categoryId: 'food',
        personIds: ['wife'],
        note: 'guests',
        priceBeforeDiscount: 2000,
        toFinish: true,
      }),
    )
    expect(proposal().rows[0]).not.toHaveProperty('shopId')
    expect(textAt(0, 'amount')).toBe('15.00 TMT')
    expectNothingWritten()
    expect(useEntered.getState()).toMatchObject({ ids: [], rowsEntered: false })
  })

  it('in any field of the header', async () => {
    const { user } = await scanned()

    await user.click(field('Shop'))
    await user.keyboard('{Enter}')
    await user.keyboard(
      '12-10{Enter}Dollars{Enter}{Enter}@Wife{Enter}{Enter}guests{Enter}40{Enter}',
    )

    await waitFor(() =>
      expect(proposal().header).toMatchObject({
        shopId: 'ak-gaya',
        date: '2026-12-10',
        walletId: 'usd',
        personIds: ['wife'],
        note: 'guests',
        printedTotal: 4000,
      }),
    )
    expect(textAt(0, 'people')).toBe('@Wife')
    expect(textAt(0, 'amount')).toBe('12.00 USD')
    expectNothingWritten()
  })

  it('and a refused value stays in its place with its reason', async () => {
    const { user } = await scanned()

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, '{Enter}')
    expect(cellAt(0, 'amount').getAttribute('aria-invalid')).toBe('true')
    await user.keyboard('k')
    expect(add().getByText('Not kept: a row needs an amount')).toBeTruthy()
    expect(proposal().rows[0]!.amount).toBe(1200)

    await user.click(field('Date'))
    await user.keyboard('99{Enter}')
    await waitFor(() => expect(add().getByText('Not kept: not a day, such as 12-18')).toBeTruthy())
    expect(proposal().header.date).toBe('2026-12-15')
    expectNothingWritten()
  })

  it('and a row that lost its wallet’s currency loses its rate', async () => {
    const { user } = await scanned()
    act(() =>
      useScanQueue.setState({
        queue: [{ ...proposal(), rows: [{ ...proposal().rows[0]!, walletId: 'cash', rate: 2 }] }],
      }),
    )

    await user.click(field('Wallet'))
    await user.keyboard('Dollars{Enter}')

    await waitFor(() => expect(proposal().rows[0]).toMatchObject({ walletId: 'usd', rate: null }))
  })
})

it.each(['date:12-10', 'shop:Ak_gaya'])(
  'refuses %s in a row, as the header has it for all of them',
  async (typed) => {
    const { user } = await scanned()
    act(() => selectCell(proposal().rows[0]!.id, gridFields.indexOf('more')))
    await retype(user, typed)
    await user.keyboard('{Enter}')

    await waitFor(() => expect(cellAt(0, 'more').getAttribute('aria-invalid')).toBe('true'))
    expect(proposal().rows[0]).not.toHaveProperty('date')
    expect(proposal().rows[0]).not.toHaveProperty('shopId')
  },
)

describe('"Create …" taken by hand in a proposal', () => {
  it('makes an item at once, and only that', async () => {
    const { user } = await scanned({ shop: 'Yimpaş' })
    await user.keyboard('j')
    await retype(user, 'Corek{Enter}')

    await waitFor(() => expect(textAt(1, 'item')).toBe('Corek'))
    expect(made).toEqual(['item Corek'])
    expect(proposal().rows[1]).toMatchObject({ itemId: 'made-Corek', printedText: 'COREK_AK' })
    expect(proposal().rows[1]!.newNames).toBeUndefined()
    expect(proposal().header.newNames).toHaveLength(1)
    expectNothingWritten()
  })

  it('makes the proposed name in another case at once, as typed', async () => {
    const { user } = await scanned()
    await user.keyboard('j')
    await retype(user, 'Corek ak{Enter}')

    await waitFor(() => expect(textAt(1, 'item')).toBe('Corek ak'))
    expect(made).toEqual(['item Corek ak'])
  })

  it('makes a shop at once', async () => {
    const { user } = await scanned({ shop: 'Yimpaş' })
    await user.click(field('Shop'))
    await user.keyboard('Yimpas{Enter}')

    await waitFor(() => expect(field('Shop').value).toBe('Yimpas'))
    expect(made).toEqual(['shop Yimpas'])
    expect(proposal().header).toMatchObject({ shopId: 'made-Yimpas' })
    expect(proposal().header.newNames).toBeUndefined()
    expectNothingWritten()
  })

  it('does not come over a shop chosen while the name was being made', async () => {
    const { user } = await scanned({ shop: null })
    const { promise, resolve } = Promise.withResolvers<void>()
    wait = promise
    await user.click(field('Shop'))
    await user.keyboard('Yimpas{Enter}')
    await user.click(field('Shop'))
    await user.keyboard('Ak gaya{Enter}')
    await act(async () => resolve(await Promise.resolve()))

    await waitFor(() => expect(field('Shop').value).toBe('Ak gaya'))
    expect(made).toEqual(['shop Yimpas'])
  })

  it('leaves no trace on a row that was deleted while the name was being made', async () => {
    const { user } = await scanned()
    const { promise, resolve } = Promise.withResolvers<void>()
    wait = promise
    await retype(user, 'Soap{Enter}')
    await user.keyboard(`k${prefix}x`)
    await act(async () => resolve(await Promise.resolve()))

    expect(proposal().rows.map(({ printedText }) => printedText)).toEqual(['COREK_AK'])
    expectNothingWritten()
  })
})

describe('the commands of the add pane while a proposal is open', () => {
  it('add an empty row to the proposal', async () => {
    const { user } = await scanned()
    await user.keyboard('{Alt>}r{/Alt}')

    await waitFor(() => expect(proposal().rows).toHaveLength(3))
    expect(hasFocus(cellAt(2, 'item'))).toBe(true)
    await retype(user, 'Milk{Tab}{ArrowRight}{ArrowRight}{ArrowRight}5{Enter}')
    await waitFor(() =>
      expect(proposal().rows[2]).toMatchObject({
        itemId: 'milk',
        amount: 500,
        printedText: null,
        unitPrice: null,
        reasons: [],
      }),
    )
    expect(proposal().rows[2]).not.toHaveProperty('onReceipt')
    expect(useEntered.getState().ids).toEqual([])
    expectNothingWritten()
  })

  it('repeat the last proposed row with the value that is being typed, and the name it waits with', async () => {
    const { user } = await scanned()
    await user.keyboard('j')
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await user.keyboard('{Backspace}Food{Alt>}a{/Alt}')

    await waitFor(() => expect(proposal().rows).toHaveLength(3))
    expect(proposal().rows[2]).toMatchObject({
      itemId: proposal().rows[1]!.itemId,
      newNames: proposal().rows[1]!.newNames,
      categoryId: 'food',
      amount: null,
      printedText: null,
    })
    expect(hasFocus(screen.getByRole('textbox', { name: 'Edit qty' }))).toBe(true)
    expectNothingWritten()
  })

  it('drop the row with no Undo and no write', async () => {
    const { user } = await scanned()
    await user.keyboard(`${prefix}x`)

    expect(proposal().rows.map(({ printedText }) => printedText)).toEqual(['COREK_AK'])
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()

    await user.keyboard(`${prefix}x`)
    expect(proposal().rows).toEqual([])
    expect(add().getByText('No rows in this proposal')).toBeTruthy()
    expect(hasFocus(screen.getByRole('textbox', { name: 'Edit shop name' }))).toBe(true)
    expectNothingWritten()
  })

  it('step the date of the proposal', async () => {
    const { user } = await scanned()
    await user.keyboard('{Alt>}[BracketLeft][BracketLeft]{/Alt}')
    expect(field('Date').value).toBe('2026-12-13')
    await user.keyboard('{Alt>}[BracketRight]{/Alt}')
    expect(field('Date').value).toBe('2026-12-14')
    expectNothingWritten()
  })

  it('do nothing to receipts and to just entered', async () => {
    stored.rows = [row('single', '2026-12-17', 'single')]
    useEntered.setState({ ids: ['single'] })
    const { user } = await scanned()
    for (const id of ['receipt', 'continue-receipt', 'add-in', 'take-out', 'clear-entered']) {
      expect(usable()).not.toContain(id)
    }

    await user.keyboard(`${prefix}r{Alt>}c{/Alt}${prefix}k${prefix}p${prefix}o`)

    expect(useEntered.getState().ids).toEqual(['single'])
    expectNothingWritten()
  })

  it('move from the header and from the photo to the grid with "Add transactions"', async () => {
    const { user } = await scanned()
    await user.click(field('Note'))
    await user.keyboard(`${prefix}n`)
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)

    await user.keyboard(`${prefix}1`)
    expect(usePaneStore.getState().activeName).toBe('photo')
    await user.keyboard(`${prefix}n`)
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
  })

  it('have no pane 3', async () => {
    const { user } = await scanned()
    await user.keyboard(`${prefix}3`)
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
  })
})

const receipt: OpenReceipt = {
  id: 'r1',
  date: '2026-12-10',
  walletId: 'cash',
  shopId: null,
  eventId: null,
  personIds: [],
  tagIds: [],
  note: 'of another tab',
  printedTotal: null,
}

describe('a proposal stays', () => {
  it('when another tab opens a receipt, which shows once the proposal is gone', async () => {
    const { user } = await scanned()
    act(() => {
      stored.openReceipt = [{ ...receipt, personIds: '[]', tagIds: '[]' }]
      stored.receiptLines = [row('a', '2026-12-10', 'line', { receiptId: 'r1', position: 1 })]
      changed.tell()
    })

    expect(screen.queryByRole('complementary', { name: 'Receipt' })).toBeNull()
    expect(field('Note').value).toBe('')
    expect(gridRows()).toHaveLength(2)
    await user.keyboard('{Alt>}r{/Alt}{Alt>}[BracketRight]{/Alt}')
    await waitFor(() => expect(proposal().rows).toHaveLength(3))
    expectNothingWritten()

    act(() => useScanQueue.setState({ queue: [] }))
    expect(screen.getByRole('complementary', { name: 'Receipt' })).toBeTruthy()
    expect(field('Note').value).toBe('of another tab')
  })

  it('behind the details of a transaction, and shows again with the add pane', async () => {
    const { user } = await scanned()
    await retype(user, 'Bread{Enter}')
    await waitFor(() => expect(textAt(0, 'item')).toBe('Bread'))
    act(() => useList.setState({ chosen: 'now' }))
    await waitFor(() => expect(shownDetails()).toBeTruthy())

    await user.keyboard(`${prefix}n`)

    expect(rightPane()).toEqual(['Add'])
    expect(textAt(0, 'item')).toBe('Bread')
    await waitFor(() => expect(hasFocus(cellAt(1, 'item'))).toBe(true))
  })

  it.each([
    ['the selection', () => useSelection.setState({ ids: ['now'] })],
    ['the search form', () => useList.setState({ searchFormOpen: true })],
  ])('behind %s, and shows again with the add pane', async (_, cover) => {
    const { user } = await scanned()
    act(cover)
    expect(rightPane()).not.toContain('Add')

    await user.keyboard(`${prefix}n`)

    expect(rightPane()).toEqual(['Add'])
    await waitFor(() => expect(hasFocus(cellAt(0, 'item'))).toBe(true))
  })

  it('when another page was open, with the keyboard in its grid', async () => {
    const { router } = await scanned()
    await act(() => router.navigate({ to: '/wallets' }))
    expect(grid()).toBeNull()

    await act(() => router.navigate({ to: '/' }))

    expect(textAt(0, 'item')).toBe('Milk')
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
  })
})

it('gives the quick line back with what was typed in it', async () => {
  const { user } = await open()
  await user.type(quickLine()!, '/taxi 20')
  await show()
  expect(quickLine()).toBeNull()

  act(() => useScanQueue.setState({ queue: [] }))

  expect(quickLine()).toHaveProperty('value', '/taxi 20')
})

it('leaves the add pane as it is for a scan that failed', async () => {
  await open()
  act(() => useScanQueue.setState({ queue: [failed] }))
  expect(quickLine()).toBeTruthy()
  expect(usable()).toContain('receipt')
})

const earlier = (printedText: string, itemId: string): EarlierLine => ({
  printedText,
  itemId,
  productId: null,
  categoryId: 'food',
  unitId: 'unit-pack',
  sizeQuantity: null,
  sizeUnitId: null,
})
const threeLines = {
  lines: [line('SUT 1L', '12.00'), line('COREK', '23.00'), line('SABUN', '5.00')],
}
const shops = [
  { id: 'ak-gaya', name: 'Ak gaya' },
  { id: 'yimpas', name: 'Yimpaş' },
  { id: 'bazar', name: 'Bazar' },
]
/** The line under the row, or nothing. */
const whyAt = (at: number) => {
  const all = within(grid()!).getAllByRole('row')
  const next = all[all.indexOf(gridRows()[at]!) + 1]
  return next?.dataset.row === undefined ? next?.textContent : undefined
}
const toNext = (user: User) => user.keyboard('{Alt>}m{/Alt}')
const idOfShop = (name: string) => shops.find((shop) => shop.name === name)!.id

describe('the rows of a proposal', () => {
  beforeEach(() => {
    stored.shop = shops
    stored.item = [...stored.item, { id: 'soap', name: 'Soap' }]
    stored.readPrintedTexts.mockImplementation((shopId) =>
      Promise.resolve(
        shopId === 'ak-gaya' ? [earlier('sut 1l', 'milk'), earlier('CÖREK', 'bread')] : [],
      ),
    )
  })

  it('have what the shop printed before, and say why they need a look', async () => {
    await scanned(threeLines)

    expect([0, 1, 2].map((at) => textAt(at, 'item'))).toEqual(['Milk', 'Bread', 'Create “SABUN”'])
    expect(textAt(0, 'unit')).toBe('pack')
    expect(textAt(0, 'category')).toBe('Food')
    expect(whyAt(0)).toBeUndefined()
    expect(whyAt(1)).toContain('Only a near match: “CÖREK”.')
    expect(whyAt(2)).toContain('The item is new.')
    expect(add().getByText(/2 rows to check/)).toBeTruthy()
    expect(stored.readPrintedTexts.mock.calls).toEqual([['ak-gaya']])
  })

  it('are all marked on a first scan at a shop, whose matches are not asked for', async () => {
    await scanned({ ...threeLines, shop: 'New shop' })
    expect([0, 1, 2].every((at) => whyAt(at) !== undefined)).toBe(true)
    expect(stored.readPrintedTexts).not.toHaveBeenCalled()
  })

  it('show only once their matches are there', async () => {
    const matches = held<EarlierLine[]>()
    stored.readPrintedTexts.mockReturnValue(matches.promise)
    await open()
    act(() => void startShowing(threeLines))
    expect(grid()).toBeNull()

    await matches.answer([earlier('SUT 1L', 'bread')])
    await waitFor(() => expect(grid()).toBeTruthy())

    expect(textAt(0, 'item')).toBe('Bread')
  })

  it.each([
    ['dropped', []],
    ['replaced by another', [{ ...running, id: 'other' }]],
  ])('do not show when the scan was %s before their matches came', async (_, queue) => {
    const matches = held<EarlierLine[]>()
    stored.readPrintedTexts.mockReturnValue(matches.promise)
    await open()
    act(() => void startShowing(threeLines))
    await waitFor(() => expect(stored.readPrintedTexts).toHaveBeenCalled())
    act(() => useScanQueue.setState({ queue }))
    await matches.answer([])

    expect(useScanQueue.getState().queue).toBe(queue)
    expect(grid()).toBeNull()
  })

  it('lose the reasons about a cell with its edit, and then their mark', async () => {
    const { user } = await scanned({
      lines: [line('SABUN', '12.00', { quantity: '2', unit_price: '5.00' })],
    })
    expect(whyAt(0)).toContain('The item is new.')
    expect(whyAt(0)).toContain('Quantity times unit price is 10.00, but 12.00 is printed.')

    await retype(user, 'Soap{Enter}')
    await waitFor(() => expect(whyAt(0)).not.toContain('The item is new.'))
    expect(whyAt(0)).toContain('Quantity times unit price')

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, '10{Enter}')
    await waitFor(() => expect(whyAt(0)).toBeUndefined())
    expect(add().queryByText(/to check/)).toBeNull()
    expectNothingWritten()
  })
})

describe('"Next row to check"', () => {
  beforeEach(() => stored.readPrintedTexts.mockResolvedValue([earlier('SUT 1L', 'milk')]))

  it('goes to the next marked row, and from the last to the first', async () => {
    const { user } = await scanned(threeLines)
    for (const at of [1, 2, 1]) {
      await toNext(user)
      await waitFor(() => expect(hasFocus(cellAt(at, 'item'))).toBe(true))
    }
  })

  it('keeps what is being typed first, which may take the mark away', async () => {
    const { user } = await scanned(threeLines)
    await toNext(user)
    await waitFor(() => expect(hasFocus(cellAt(1, 'item'))).toBe(true))
    await retype(user, 'Bread')
    await toNext(user)

    await waitFor(() => expect(hasFocus(cellAt(2, 'item'))).toBe(true))
    expect(textAt(1, 'item')).toBe('Bread')
    expect(whyAt(1)).toBeUndefined()
  })

  it('stays with a value that is refused', async () => {
    const { user } = await scanned(threeLines)
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, 'abc')
    await toNext(user)

    await waitFor(() => expect(cellAt(0, 'amount').getAttribute('aria-invalid')).toBe('true'))
    expect(hasFocus(cellAt(0, 'amount'))).toBe(true)
  })

  it('works from the header, and from the details that cover the proposal', async () => {
    const { user } = await scanned(threeLines)
    await user.click(field('Note'))
    await user.keyboard('guests')
    await toNext(user)
    await waitFor(() => expect(hasFocus(cellAt(1, 'item'))).toBe(true))
    expect(proposal().header.note).toBe('guests')

    act(() => useList.setState({ chosen: 'now' }))
    await waitFor(() => expect(shownDetails()).toBeTruthy())
    await toNext(user)
    await waitFor(() => expect(hasFocus(cellAt(2, 'item'))).toBe(true))
  })

  it('is not usable with no marked row and with no proposal', async () => {
    await open()
    expect(usable()).not.toContain('next-to-check')
    await show({ lines: [line('SUT 1L', '12.00')] })
    expect(usable()).not.toContain('next-to-check')
    await show(threeLines)
    expect(usable()).toContain('next-to-check')
  })
})

async function changeShop(user: User, name: string) {
  await user.click(field('Shop'))
  await user.keyboard(name)
  await user.keyboard('{Enter}')
  await waitFor(() => expect(proposal().header.shopId).toBe(idOfShop(name)))
}

describe('another shop in the header', () => {
  let answers: Record<string, (found: EarlierLine[]) => void>
  beforeEach(() => {
    stored.shop = shops
    answers = {}
  })

  /** From here on each shop answers when the test says so. */
  const answerLate = () =>
    stored.readPrintedTexts.mockImplementation(
      (shopId) => new Promise((resolve) => (answers[shopId] = resolve)),
    )
  const answer = (shopId: string, ...found: EarlierLine[]) =>
    act(async () => {
      answers[shopId]!(found)
      await Promise.resolve()
    })

  it('matches again the rows that were not edited, and only those', async () => {
    stored.readPrintedTexts.mockImplementation((shopId) =>
      Promise.resolve(
        shopId === 'yimpas' ? [earlier('SUT 1L', 'bread'), earlier('SABUN', 'milk')] : [],
      ),
    )
    const { user } = await scanned(threeLines)
    await retype(user, 'Milk{Enter}')
    await waitFor(() => expect(textAt(0, 'item')).toBe('Milk'))

    await changeShop(user, 'Yimpaş')

    await waitFor(() => expect(textAt(2, 'item')).toBe('Milk'))
    expect(textAt(0, 'item')).toBe('Milk')
    expect(whyAt(1)).toContain('The item is new.')
    expect(whyAt(2)).toBeUndefined()
    expect(proposal().rows[2]!.newNames).toBeUndefined()
    expect(stored.readPrintedTexts.mock.calls).toEqual([['ak-gaya'], ['yimpas']])
    expectNothingWritten()
  })

  it('takes the matches away when it is a new name', async () => {
    stored.readPrintedTexts.mockImplementation((shopId) =>
      Promise.resolve(shopId === 'ak-gaya' ? [earlier('SUT 1L', 'milk')] : []),
    )
    const { user } = await scanned(threeLines)
    expect(whyAt(0)).toBeUndefined()

    await user.click(field('Shop'))
    await user.keyboard('Corner{Enter}')

    await waitFor(() => expect(whyAt(0)).toContain('The item is new.'))
  })

  it.each([
    ['last', ['bazar', 'yimpas']],
    ['first', ['yimpas', 'bazar']],
  ])('ends with the matches of the last one when the first shop answers %s', async (_, order) => {
    const { user } = await scanned(threeLines)
    answerLate()
    await changeShop(user, 'Yimpaş')
    await changeShop(user, 'Bazar')
    const found = {
      yimpas: [earlier('SUT 1L', 'milk'), earlier('COREK', 'milk')],
      bazar: [earlier('SUT 1L', 'bread')],
    }
    for (const shopId of order as (keyof typeof found)[]) {
      await answer(shopId, ...found[shopId])
      expect(textAt(0, 'item')).not.toBe('Milk')
    }

    await waitFor(() => expect(textAt(0, 'item')).toBe('Bread'))
    expect(textAt(1, 'item')).toBe('Create “COREK”')
  })

  it('leaves a row alone that is edited while its matches are asked for', async () => {
    const { user } = await scanned(threeLines)
    answerLate()
    await changeShop(user, 'Yimpaş')
    act(() => selectCell(proposal().rows[0]!.id, gridFields.indexOf('amount')))
    await retype(user, '15{Enter}')
    await waitFor(() => expect(textAt(0, 'amount')).toBe('15.00 TMT'))

    await answer('yimpas', earlier('SUT 1L', 'bread'), earlier('COREK', 'bread'))

    await waitFor(() => expect(textAt(1, 'item')).toBe('Bread'))
    expect(textAt(0, 'item')).toBe('Create “SUT 1L”')
    expect(textAt(0, 'amount')).toBe('15.00 TMT')
  })

  it('keeps what is being typed in a cell when its matches come', async () => {
    const { user } = await scanned(threeLines)
    answerLate()
    await changeShop(user, 'Yimpaş')
    act(() => selectCell(proposal().rows[0]!.id, gridFields.indexOf('amount')))
    await user.keyboard('{Backspace}15')

    await answer('yimpas', earlier('SUT 1L', 'bread'))
    await user.keyboard('{Enter}')

    await waitFor(() => expect(textAt(0, 'amount')).toBe('15.00 TMT'))
    expect(textAt(0, 'item')).toBe('Bread')
  })
})

const accept = '{Meta>}{Enter}{/Meta}'
const accepted = () => vi.mocked(acceptProposal).mock.calls
const message = () => useUndoStore.getState().message?.text
const slip = () => screen.queryByRole('complementary', { name: 'Receipt' })
/** Everything that a key started has ended. */
const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)))

describe('accepting a proposal', () => {
  it.each([
    ['Cmd', '{Meta>}{Enter}{/Meta}'],
    ['Ctrl', '{Control>}{Enter}{/Control}'],
  ])('with %s+Enter saves all of it at once and shows its receipt', async (_, keys) => {
    const { user } = await scanned({ shop: 'Yimpaş' })
    const [first, second] = proposal().rows
    const { shopId } = proposal().header

    await user.keyboard(keys)

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()).toHaveLength(1)
    const [header, rows] = accepted()[0]!
    expect(header).toMatchObject({
      shopId,
      newNames: [{ name: 'Yimpaş' }],
      date: '2026-12-15',
      printedTotal: 3500,
    })
    expect(rows).toMatchObject([
      { printedText: 'SUT 1L', itemId: 'milk', amount: 1200, categoryId: 'food', quantity: 1000 },
      { printedText: 'COREK_AK', itemId: second!.itemId, newNames: second!.newNames, amount: 2300 },
    ])
    expect(rows[0]).toMatchObject({ toFinish: false })
    for (const field of ['id', 'unitPrice', 'reasons', 'line']) {
      expect(first).toHaveProperty(field)
      expect(rows[0]).not.toHaveProperty(field)
    }
    expect(grid()).toBeNull()
    expect(add().queryByText('Proposal, nothing saved yet')).toBeNull()
    expect(quickLine()).toBeTruthy()
    await waitFor(() => expect(hasFocus(quickLine()!)).toBe(true))
    expect(useGrid.getState().selected).toBeUndefined()
    expect(useReceiptSwitch.getState().to).toBeUndefined()
    expect(message()).toBeUndefined()
    expect(useEntered.getState().rowsEntered).toBe(true)
  })

  it('keeps the value being typed in a cell first', async () => {
    const { user } = await scanned()
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, `15${accept}`)

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1][0]).toMatchObject({ amount: 1500 })
  })

  it('keeps the value being typed in the header first', async () => {
    const { user } = await scanned()
    await user.click(field('Note'))
    await user.keyboard(`guests${accept}`)

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![0]).toMatchObject({ note: 'guests' })
  })

  it.each(['the palette', 'the button', 'a header field'])(
    'keeps the value of a cell that lost the keyboard to %s',
    async (to) => {
      const { user } = await scanned()
      await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
      await retype(user, '15')
      if (to === 'the palette') {
        await user.keyboard('{Meta>}k{/Meta}')
        await user.keyboard('accept the scan{Enter}')
      } else if (to === 'the button') {
        await user.click(add().getByRole('button', { name: /^Accept/ }))
      } else {
        await user.click(field('Note'))
        await user.keyboard(accept)
      }

      await waitFor(() => expect(slip()).toBeTruthy())
      expect(accepted()[0]![1][0]).toMatchObject({ amount: 1500 })
      await settled()
      expect(hasFocus(quickLine()!)).toBe(true)
    },
  )

  it('waits for a name that a cell left before is still making', async () => {
    const { user } = await scanned()
    const { promise, resolve } = Promise.withResolvers<void>()
    wait = promise
    await retype(user, 'Soap{Enter}')
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, `9${accept}`)
    await settled()
    expect(acceptProposal).not.toHaveBeenCalled()

    await act(async () => resolve(await Promise.resolve()))

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1]).toMatchObject([{ itemId: 'made-Soap' }, { amount: 900 }])
  })

  it('saves nothing when the typed value is refused, also when asked again', async () => {
    const { user } = await scanned()
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, `abc${accept}`)

    await waitFor(() => expect(cellAt(0, 'amount').getAttribute('aria-invalid')).toBe('true'))
    expect(textAt(0, 'amount')).toBe('abc')
    expect(add().getByText(/^Not kept: /)).toBeTruthy()
    await user.keyboard('jh')
    await user.keyboard(accept)
    await settled()

    expect(hasFocus(cellAt(0, 'amount'))).toBe(true)
    expect(proposal().rows[0]!.amount).toBe(1200)
    expectNothingWritten()

    await retype(user, `13${accept}`)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1][0]).toMatchObject({ amount: 1300 })
  })

  it('saves nothing when a value typed in the header is refused, and goes back to it', async () => {
    const { user } = await scanned()
    await user.click(field('Date'))
    await user.keyboard(`99${accept}`)

    await waitFor(() => expect(add().getByText('Not kept: not a day, such as 12-18')).toBeTruthy())
    await settled()
    const editor = screen.getByRole<HTMLInputElement>('textbox', { name: 'Edit date' })
    expect(hasFocus(editor)).toBe(true)
    expect(editor.value).toBe('99')
    expectNothingWritten()
  })

  it('goes to the amount of the first row without one and says why', async () => {
    const { user } = await scanned({
      lines: [line('SUT', '12.00'), line('CAY', ''), line('NAN', '0.00')],
    })
    await user.keyboard(accept)

    await waitFor(() => expect(hasFocus(cellAt(1, 'amount'))).toBe(true))
    expect(add().getByText('Not kept: a row needs an amount')).toBeTruthy()
    expect(cellAt(2, 'amount').getAttribute('aria-invalid')).toBeNull()

    await user.keyboard(`5${accept}`)
    await waitFor(() => expect(hasFocus(cellAt(2, 'amount'))).toBe(true))
    expectNothingWritten()

    await retype(user, `6${accept}`)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1]).toMatchObject([{ amount: 1200 }, { amount: 500 }, { amount: 600 }])
  })

  it('leaves the proposal as it was when the database refuses it', async () => {
    const { user } = await scanned()
    vi.mocked(acceptProposal).mockRejectedValueOnce(new IntegrityError('This wallet is archived.'))
    const before = proposal()

    await user.keyboard(accept)

    await waitFor(() => expect(message()).toBe('This wallet is archived.'))
    expect(proposal()).toEqual(before)
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
    expect(useEntered.getState().rowsEntered).toBe(false)

    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
  })

  it('leaves a refused amount as typed on a row that has none', async () => {
    const { user } = await scanned({ lines: [line('CAY', '')] })
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}')
    await retype(user, `12x${accept}`)
    await settled()

    expect(textAt(0, 'amount')).toBe('12x')
    expect(add().queryByText('Not kept: a row needs an amount')).toBeNull()
    expect(hasFocus(cellAt(0, 'amount'))).toBe(true)
    expectNothingWritten()
  })

  it('goes to a refund without an expense category, whose mark goes with a category', async () => {
    const { user } = await scanned({ lines: [line('SUT', '12.00'), line('NAN', '4.00')] })
    act(() => selectCell(proposal().rows[1]!.id, gridFields.indexOf('more')))
    await retype(user, `!refund${accept}`)

    const reason = 'Not kept: A refund needs an expense category.'
    await waitFor(() => expect(add().getByText(reason)).toBeTruthy())
    expect(hasFocus(cellAt(1, 'more'))).toBe(true)
    expect(textAt(1, 'more')).toBe('!refund')
    expectNothingWritten()

    act(() => selectCell(proposal().rows[1]!.id, gridFields.indexOf('category')))
    await retype(user, 'Food{Enter}')
    await waitFor(() => expect(cellAt(1, 'more').getAttribute('aria-invalid')).toBeNull())
    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1][1]).toMatchObject({ refund: true, categoryId: 'food' })
  })

  it('goes to an amount that is not below the price before the discount', async () => {
    const { user } = await scanned()
    act(() => selectCell(proposal().rows[0]!.id, gridFields.indexOf('more')))
    await retype(user, 'was:11{Enter}')
    await user.keyboard(accept)

    const reason = 'Not kept: The price before discount must be more than the amount.'
    await waitFor(() => expect(add().getByText(reason)).toBeTruthy())
    expect(hasFocus(cellAt(0, 'amount'))).toBe(true)
    expect(textAt(0, 'amount')).toBe('12.00 TMT')

    await retype(user, `10${accept}`)
    await waitFor(() => expect(slip()).toBeTruthy())
  })

  it('goes to an item that was deleted since, which Enter then clears', async () => {
    const { user } = await scanned()
    stored.item = stored.item.filter(({ id }) => id !== 'milk')
    act(() => changed.tell())
    await user.keyboard(accept)

    const reason = 'Not kept: The item no longer exists. It may have been deleted in another tab.'
    await waitFor(() => expect(add().getByText(reason)).toBeTruthy())
    expect(hasFocus(cellAt(0, 'item'))).toBe(true)
    expectNothingWritten()

    await user.keyboard('{Enter}')
    await user.keyboard('{Enter}')
    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1][0]).toMatchObject({ itemId: null })
  })

  it('goes to a shop that was deleted since, which Enter then clears', async () => {
    const { user } = await scanned()
    stored.shop = []
    act(() => changed.tell())
    await user.keyboard(accept)

    const reason = 'Not kept: The shop no longer exists. It may have been deleted in another tab.'
    await waitFor(() => expect(add().getByText(reason)).toBeTruthy())
    expect(hasFocus(screen.getByRole('textbox', { name: 'Edit shop name' }))).toBe(true)
    expectNothingWritten()

    await user.keyboard('{Enter}')
    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![0]).toMatchObject({ shopId: null })
  })

  it('names a deleted person of a narrow grid in More', async () => {
    const { user } = await scanned()
    act(() => selectCell(proposal().rows[0]!.id, gridFields.indexOf('people')))
    await retype(user, '@Wife{Enter}')
    await waitFor(() => expect(proposal().rows[0]!.personIds).toEqual(['wife']))
    stored.person = []
    act(() => {
      useGrid.setState({ folded: ['event', 'note', 'tags', 'people'] })
      changed.tell()
    })
    await user.keyboard(accept)

    await waitFor(() => expect(useGrid.getState().selected?.col).toBe(gridFields.indexOf('more')))
    expect(add().getByText(/^Not kept: The person no longer exists\./)).toBeTruthy()
    expectNothingWritten()
  })

  it('saves once when asked twice', async () => {
    const { user } = await scanned()
    const { promise, resolve } = Promise.withResolvers<typeof acceptedId>()
    vi.mocked(acceptProposal).mockReturnValue(promise)
    await user.keyboard(accept + accept)
    await act(async () => resolve(await Promise.resolve(acceptedId)))

    await waitFor(() => expect(grid()).toBeNull())
    expect(acceptProposal).toHaveBeenCalledOnce()
  })
})

const question = () => screen.queryByRole('dialog', { name: 'Discard this scan?' })
const discard = async (user: User) => {
  await user.keyboard('{Meta>}k{/Meta}')
  await user.keyboard('discard the scan{Enter}')
  await waitFor(() => expect(question()).toBeTruthy())
}

describe('discarding a proposal', () => {
  it('asks first, and writes nothing', async () => {
    const { user } = await scanned({ shop: 'Yimpaş' })
    await discard(user)
    expect(proposal()).toBeTruthy()

    await user.keyboard('{Tab}{Enter}')

    await waitFor(() => expect(question()).toBeNull())
    expect(useScanQueue.getState().queue).toEqual([])
    expect(grid()).toBeNull()
    await settled()
    expect(hasFocus(quickLine()!)).toBe(true)
    expect(made).toEqual([])
    expectNothingWritten()
  })

  it('keeps the proposal and the place on Escape, and cannot accept meanwhile', async () => {
    const { user } = await scanned()
    await discard(user)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Keep it' }), {
      key: 'Enter',
      metaKey: true,
    })
    await settled()
    expect(acceptProposal).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')

    await waitFor(() => expect(question()).toBeNull())
    expect(proposal().rows).toHaveLength(2)
    await waitFor(() => expect(hasFocus(cellAt(0, 'item'))).toBe(true))
  })

  it('starts on "Keep it", so that Enter loses nothing', async () => {
    const { user } = await scanned()
    await discard(user)
    await waitFor(() =>
      expect(hasFocus(screen.getByRole('button', { name: 'Keep it' }))).toBe(true),
    )
    await user.keyboard('{Enter}')

    await waitFor(() => expect(question()).toBeNull())
    expect(proposal().rows).toHaveLength(2)
  })

  it('leaves the names that were made by hand', async () => {
    const { user } = await scanned()
    await retype(user, 'Soap{Enter}')
    await waitFor(() => expect(made).toEqual(['item Soap']))
    await discard(user)
    await user.keyboard('{Tab}{Enter}')

    await waitFor(() => expect(grid()).toBeNull())
    expect(stored.item.map(({ name }) => name)).toEqual(['Milk', 'Bread', 'Soap'])
  })
})

describe('accept and discard are usable', () => {
  const both = ['accept-scan', 'discard-scan']
  const usableOnes = () => usable().filter((id) => both.includes(id))

  it('only with a proposal', async () => {
    const { user } = await open()
    expect(usableOnes()).toEqual([])
    await user.keyboard(accept)
    await show()
    expect(new Set(usableOnes())).toEqual(new Set(both))
  })

  it.each([
    ['the details', () => useList.setState({ chosen: 'now' })],
    ['the selection', () => useSelection.setState({ ids: ['now'] })],
    ['the search form', () => useList.setState({ searchFormOpen: true })],
  ])('not behind %s', async (_, cover) => {
    const { user } = await scanned()
    act(cover)
    expect(usableOnes()).toEqual([])
    await user.keyboard(accept)
    await settled()
    expectNothingWritten()
  })

  it('not on another page', async () => {
    const { router } = await scanned()
    await act(() => router.navigate({ to: '/wallets' }))
    expect(usableOnes()).toEqual([])
  })
})

/** Whether the browser would ask. */
const asks = () => !dispatchEvent(new Event('beforeunload', { cancelable: true }))

describe('leaving the page', () => {
  it('asks while a scan runs or a proposal is open, and not otherwise', async () => {
    const { user } = await open()
    expect(asks()).toBe(false)
    act(() => useScanQueue.setState({ queue: [running] }))
    expect(asks()).toBe(true)
    act(() => useScanQueue.setState({ queue: [failed] }))
    expect(asks()).toBe(false)
    await show()
    expect(asks()).toBe(true)

    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(asks()).toBe(false)
  })

  it('asks also on another page', async () => {
    const { router } = await scanned()
    await act(() => router.navigate({ to: '/wallets' }))
    expect(asks()).toBe(true)
  })

  it('asks nothing at once after a restore or an exit has dropped the scan', async () => {
    await scanned()
    act(() => {
      dropUnsavedWork()
      // Before anything is drawn again, as the page leaves in the same moment.
      expect(asks()).toBe(false)
    })
    expect(useScanQueue.getState().queue).toEqual([])
  })
})

describe('accepting a proposal with marked rows', () => {
  beforeEach(() => {
    stored.shop = shops
  })

  it('is not stopped by them, and leaves no mark', async () => {
    const { user } = await scanned(threeLines)
    expect(add().getByText(/3 rows to check/)).toBeTruthy()

    await user.keyboard(accept)

    await waitFor(() => expect(slip()).toBeTruthy())
    const [header, rows] = accepted()[0]!
    expect(rows).toHaveLength(3)
    expect(JSON.stringify([header, rows])).not.toMatch(/reasons|"line"|The item is new/)
    expect(screen.queryByText('check this')).toBeNull()
    expect(screen.queryByText(/to check/)).toBeNull()
    expect(usable()).not.toContain('next-to-check')
  })

  it.each(['the key', 'the button', 'the key, after another field'])(
    'waits for the matches of a shop that was just changed, with %s',
    async (by) => {
      const { user } = await scanned(threeLines)
      const { promise, resolve } = Promise.withResolvers<EarlierLine[]>()
      stored.readPrintedTexts.mockReturnValue(promise)
      await changeShop(user, 'Yimpaş')
      if (by.endsWith('field')) {
        await user.click(field('Note'))
        await user.keyboard('guests{Enter}')
      }
      await (by === 'the button'
        ? user.click(add().getByRole('button', { name: /^Accept/ }))
        : user.keyboard(accept))
      await settled()
      expect(acceptProposal).not.toHaveBeenCalled()

      await act(async () => resolve(await Promise.resolve([earlier('SUT 1L', 'bread')])))

      await waitFor(() => expect(slip()).toBeTruthy())
      expect(accepted()[0]).toMatchObject([
        { shopId: 'yimpas' },
        [{ itemId: 'bread', unitId: 'unit-pack' }, {}, {}],
      ])
    },
  )

  it('waits also while the shop is still being typed', async () => {
    const { user } = await scanned(threeLines)
    const { promise, resolve } = Promise.withResolvers<EarlierLine[]>()
    stored.readPrintedTexts.mockReturnValue(promise)
    await user.click(field('Shop'))
    await user.keyboard('Yimpaş')
    await user.keyboard(accept)
    await settled()
    expect(acceptProposal).not.toHaveBeenCalled()

    await act(async () => resolve(await Promise.resolve([earlier('SUT 1L', 'bread')])))

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]![1][0]).toMatchObject({ itemId: 'bread' })
  })
})

describe('a shop whose matches cannot be read', () => {
  const reason = 'Not kept: The rows could not be matched to this shop. Press Enter to try again.'
  beforeEach(() => {
    stored.shop = shops
    vi.spyOn(console, 'error').mockImplementation(() => {})
    stored.readPrintedTexts.mockImplementation((shopId) =>
      shopId === 'yimpas' ? Promise.reject(new Error('disk')) : Promise.resolve([]),
    )
  })
  afterEach(() => {
    vi.mocked(console.error).mockRestore()
  })

  it.each(['left already', 'still being typed'])('stops Accept with the field %s', async (when) => {
    const { user } = await scanned(threeLines)
    await user.click(field('Shop'))
    await user.keyboard('Yimpaş')
    if (when === 'left already') {
      await user.keyboard('{Enter}')
      await waitFor(() => expect(add().getByText(reason)).toBeTruthy())
    }
    await user.keyboard(accept)
    await settled()

    expect(add().getByText(reason)).toBeTruthy()
    const editor = screen.getByRole<HTMLInputElement>('textbox', { name: 'Edit shop name' })
    expect(hasFocus(editor)).toBe(true)
    expect(editor.value).toBe('Yimpaş')
    await user.keyboard(accept)
    await settled()
    expectNothingWritten()

    stored.readPrintedTexts.mockResolvedValue([earlier('SUT 1L', 'bread')])
    await user.keyboard('{Enter}')
    await waitFor(() => expect(textAt(0, 'item')).toBe('Bread'))
    expect(add().queryByText(reason)).toBeNull()
    await user.keyboard(accept)
    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()[0]).toMatchObject([{ shopId: 'yimpas' }, [{ itemId: 'bread' }, {}, {}]])
  })
})

const foot = () => add().queryByRole('note', { name: 'Not in any row' })
const check = () => within(add().getByRole('group', { name: 'Total check' }))
const twice = () => add().queryByText(/^A saved receipt has the same shop/)
const goTo = (at: number, of: GridField) =>
  act(() => selectCell(proposal().rows[at]!.id, gridFields.indexOf(of)))

describe('the foot of a proposal', () => {
  const extra = { receipt_discount: '-5,00', unplaced: ['KDV 15%   23,33', 'Bonus: 12 bal'] }

  it('has the discount and the unplaced lines, which no key selects and no row counts', async () => {
    const { user } = await scanned(extra)

    expect(foot()!.textContent).toContain('-5,00')
    expect(foot()!.textContent).toContain('KDV 15%   23,33')
    expect(foot()!.textContent).toContain('Bonus: 12 bal')
    expect(
      within(foot()!).getByText(
        'After accepting, type it into Discount on the receipt to spread it.',
      ),
    ).toBeTruthy()
    expect(grid()!.contains(foot())).toBe(false)
    expect(textAt(0, 'amount')).toBe('12.00 TMT')
    expect(textAt(1, 'amount')).toBe('23.00 TMT')

    await user.keyboard('jjj')
    expect(hasFocus(cellAt(1, 'item'))).toBe(true)
  })

  it('shows also with no rows, and not with nothing to say', async () => {
    await scanned({ ...extra, lines: [] })
    expect(add().getByText('No rows in this proposal')).toBeTruthy()
    expect(foot()!.textContent).toContain('Bonus: 12 bal')

    await show()
    expect(foot()).toBeNull()
  })
})

it('brings the foot into view with the cursor in the last row, and only then', async () => {
  const { user } = await scanned({ unplaced: ['Bonus: 12 bal'] })
  const scrollIntoView = vi.fn()
  foot()!.scrollIntoView = scrollIntoView
  await user.keyboard('l')
  expect(scrollIntoView).not.toHaveBeenCalled()
  await user.keyboard('j')
  expect(scrollIntoView).toHaveBeenCalled()
})

describe('the total check of a proposal', () => {
  it('counts every row, and follows edits of the rows and of the printed total', async () => {
    const { user } = await scanned()
    expect(check().getByText(/2 lines, paid/).textContent).toContain('35.00')
    expect(check().getByText('matches')).toBeTruthy()

    goTo(0, 'amount')
    await retype(user, '10{Enter}')
    await waitFor(() => expect(check().getByText('2.00 missing')).toBeTruthy())

    await user.click(field('Printed total'))
    await user.keyboard('30{Enter}')
    await waitFor(() => expect(check().getByText('3.00 too much')).toBeTruthy())
    expectNothingWritten()
  })

  it('takes a refund off and adds nothing for a row with no amount', async () => {
    const { user } = await scanned({
      lines: [
        line('SUT 1L', '12.00', { suggestion: suggested('Milk') }),
        line('BREAD', '23.00', { suggestion: suggested('Bread') }),
        line('CAY', ''),
      ],
      total: '11.00',
    })
    expect(check().getByText('24.00 too much')).toBeTruthy()

    goTo(0, 'more')
    await retype(user, '!refund{Enter}')

    await waitFor(() => expect(check().getByText('matches')).toBeTruthy())
    expect(check().getByText(/3 lines, paid/)).toBeTruthy()
  })

  it('leaves out and names a row in a wallet of another currency', async () => {
    const { user } = await scanned()
    goTo(1, 'more')
    await retype(user, '$Dollars{Enter}')

    await waitFor(() => expect(check().getByText('1 in USD, not counted')).toBeTruthy())
    expect(check().getByText('23.00 missing')).toBeTruthy()
  })
})

describe('the warning of a receipt that was saved before', () => {
  const saved = { shopId: 'ak-gaya', date: '2026-12-15', printedTotal: 3500 }
  beforeEach(() => {
    stored.shop = shops
    stored.isSameSaved.mockImplementation(
      ({ shopId, date, printedTotal }) =>
        shopId === saved.shopId && date === saved.date && printedTotal === saved.printedTotal,
    )
  })

  it('names the three, has no button and does not stop Accept', async () => {
    const { user } = await scanned()
    const warning = add()
      .getAllByRole('status')
      .find(({ textContent }) => textContent.startsWith('A saved receipt'))!
    expect(warning.textContent).toContain('Ak gaya, 15 Dec 2026, 35.00')
    expect(within(warning).queryByRole('button')).toBeNull()

    await user.keyboard(accept)

    await waitFor(() => expect(slip()).toBeTruthy())
    expect(accepted()).toHaveLength(1)
    expect(twice()).toBeNull()
  })

  it.each([
    ['Shop', 'Bazar', 'Ak gaya'],
    ['Date', '12-14', '12-15'],
    ['Printed total', '34', '35'],
  ])('follows a change of %s', async (name, other, same) => {
    const { user } = await scanned()
    expect(twice()).toBeTruthy()
    await user.click(field(name))
    await user.keyboard([other, '{Enter}'].join(''))
    await waitFor(() => expect(twice()).toBeNull())

    await user.click(add().getByRole('textbox', { name: 'Note' }))
    await user.click(field(name))
    await user.keyboard([same, '{Enter}'].join(''))
    await waitFor(() => expect(twice()).toBeTruthy())
  })

  it.each([{ shop: 'Yimpas' }, { shop: null }, { total: null }])(
    'is not asked for with %j',
    async (extra) => {
      stored.isSameSaved.mockReturnValue(true)
      await scanned(extra)
      expect(stored.isSameSaved).not.toHaveBeenCalled()
      expect(twice()).toBeNull()
    },
  )

  it('shows only once the database has answered about what the header has now', async () => {
    stored.late = true
    await scanned()
    expect(twice()).toBeNull()

    act(() => {
      stored.late = false
      changed.tell()
    })
    expect(twice()).toBeTruthy()

    // The answer about the day before stays until the next one comes.
    stored.isSameSaved.mockReturnValue(true)
    act(() => {
      stored.late = true
      changed.tell()
    })
    expect(twice()).toBeNull()
  })
})

const doubt = (of: string) => add().queryByText(`The reader was not sure of the ${of}.`)

describe('a field of the header that the reader was not sure of', () => {
  it('says so until it is edited', async () => {
    const { user } = await scanned({ unsure: ['shop', 'date', 'total'] })
    expect([doubt('shop'), doubt('date'), doubt('printed total')].every(Boolean)).toBe(true)

    await user.click(field('Date'))
    await user.keyboard('12-14{Enter}')

    await waitFor(() => expect(doubt('date')).toBeNull())
    expect(doubt('shop')).toBeTruthy()
    expect(doubt('printed total')).toBeTruthy()
  })
})

it('leaves no warning once it is accepted', async () => {
  stored.isSameSaved.mockReturnValue(true)
  const { user } = await scanned({
    receipt_discount: '-5,00',
    unplaced: ['Bonus: 12 bal'],
    unsure: ['shop', 'date', 'total'],
  })
  const [seen, gone] = [twice(), foot()]
  expect(seen && gone).toBeTruthy()

  await user.keyboard(accept)

  await waitFor(() => expect(slip()).toBeTruthy())
  expect(twice()).toBeNull()
  expect(foot()).toBeNull()
  expect(screen.queryByText(/The reader was not sure/)).toBeNull()
  expect(JSON.stringify(accepted())).not.toMatch(/Bonus|-5,00|doubts/)
})
