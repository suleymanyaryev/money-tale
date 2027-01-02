import {
  changed,
  hasFocus,
  held,
  letProposalBeSeen,
  line as searchLine,
  messageText,
  open,
  prefix,
  rightPane,
  shownDetails,
  stored,
  tearDownPage,
  type User,
} from './search-page-setup'
import {
  acceptedId,
  acceptedReceipt,
  answerFailed,
  answerReady,
  endpoint,
  photo,
  reading,
  scans,
  setEndpoint,
  setUpScanning,
} from './scan-page-setup'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveNewNames } from '@/db/new-names'
import { acceptProposal, readScanLists } from '@/db/proposals'
import { closeReceipt, startReceipt } from '@/db/receipts'
import { allCommands, usableCommands, useCommandStore } from '@/shared/commands/commands'
import { emptyEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { Reading } from '@/shared/receipt-reading/reading'
import { dropUnsavedWork } from '@/shared/profile/unsaved-work'
import { asPhone } from '@/shared/ui/test-phone'
import { runAction, useUndoStore } from '@/shared/undo/undo-store'
import { useScanDialog } from '../stores/scan-dialog'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { useNextFocus } from '../stores/next-focus'
import { useReceiptSwitch } from '../stores/receipt-switch'
import { openProposal, shownScan, useScanQueue } from '../stores/scan-queue'
import { useSelection } from '../stores/selection'

/** The file fields that were asked to open the file chooser. */
let choosers: HTMLInputElement[]

beforeEach(() => {
  setUpScanning()
  useScanDialog.setState({ open: undefined })
  useCommandStore.setState({ paletteOpen: false })
  choosers = []
  vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
    this: HTMLInputElement,
  ) {
    choosers.push(this)
  })
  vi.mocked(startReceipt).mockClear()
  vi.mocked(resolveNewNames).mockImplementation((draft) => Promise.resolve(draft))
})
afterEach(() => {
  tearDownPage()
  vi.restoreAllMocks()
})

const usable = () => usableCommands(useCommandStore.getState().groups).map(({ id }) => id)
const state = () => shownScan(useScanQueue.getState())?.state
const named = (name: string) => screen.getByRole('button', { name })
const photoBox = () => screen.getByRole('region', { name: 'Receipt photo' })
const quickLine = () => screen.queryByRole('textbox', { name: 'Quick line' })
const detailsField = () => within(shownDetails()!).getByRole('gridcell', { selected: true })
const proposedRows = () => screen.queryByRole('grid', { name: 'Proposed rows' })
const firstItem = () => within(proposedRows()!).getAllByRole('gridcell')[0]!

const scanDialog = () => screen.queryByRole('dialog', { name: 'Scan a receipt' })
const inScanDialog = () => within(scanDialog()!)
const dialogButton = (name: string) =>
  inScanDialog().getByRole<HTMLButtonElement>('button', { name })

async function choose(files = [photo]) {
  await waitFor(() => expect(choosers).toHaveLength(1))
  const chooser = choosers.pop()!
  fireEvent.change(chooser, { target: { files } })
}

/** Opens the dialog and chooses these files in it. The keyboard is on "Scan" then. */
async function chooseInDialog(user: User, chosen = [photo]) {
  await user.keyboard(`${prefix}m`)
  await waitFor(() => expect(hasFocus(dialogButton('Choose files'))).toBe(true))
  await user.keyboard('{Enter}')
  await choose(chosen)
  await waitFor(() => expect(hasFocus(dialogButton('Scan'))).toBe(true))
}

/** Until the reader has the photo. */
async function start(user: User) {
  const before = scans.length
  await chooseInDialog(user)
  await user.keyboard('{Enter}')
  await waitFor(() => expect(scans).toHaveLength(before + 1))
}

async function scanning() {
  const { user, router } = await open()
  await start(user)
  return { user, router }
}

describe('"Scan a receipt"', () => {
  it('opens a dialog with nothing listed, and no file chooser', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)

    await waitFor(() => expect(hasFocus(dialogButton('Choose files'))).toBe(true))
    expect(choosers).toHaveLength(0)
    expect(inScanDialog().queryAllByRole('listitem')).toEqual([])
    expect(dialogButton('Scan').disabled).toBe(true)
    expect(inScanDialog().queryByRole('checkbox')).toBeNull()
  })

  it('says that no endpoint is set and offers Settings, also for one that is not tested', async () => {
    setEndpoint({ ...endpoint, imageTest: null })
    const { user, router } = await open()
    await user.keyboard(`${prefix}m`)

    expect(choosers).toHaveLength(0)
    expect(messageText()).toBe('No scanning endpoint is set.')
    const { label, action } = useUndoStore.getState().message!
    expect(label).toBe('Open Settings')
    await act(() => runAction(action!))
    expect(router.state.location.pathname).toBe('/settings')
  })

  it('waits for the database before it says anything about the endpoint', async () => {
    stored.isEndpointLate = true
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    expect(usable()).not.toContain('scan-receipt')
    expect(messageText()).toBeUndefined()

    stored.isEndpointLate = false
    act(() => setEndpoint(endpoint))
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
  })

  it('cannot run without an active wallet', async () => {
    stored.hasNoWallet = true
    const { user } = await open()
    await user.keyboard(`${prefix}m`)

    expect(usable()).not.toContain('scan-receipt')
    expect(choosers).toHaveLength(0)
    expect(messageText()).toBeUndefined()
  })

  it('opens a new chooser for images on "Choose files" each time, and a cancelled one changes nothing', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(hasFocus(dialogButton('Choose files'))).toBe(true))
    await user.keyboard('{Enter}')
    const [chooser] = choosers
    expect(chooser).toMatchObject({ type: 'file', accept: 'image/*', multiple: true, hidden: true })
    expect(chooser!.isConnected).toBe(true)
    fireEvent(chooser!, new Event('cancel'))
    expect(chooser!.isConnected).toBe(false)
    expect(inScanDialog().queryAllByRole('listitem')).toEqual([])
    expect(state()).toBeUndefined()
    expect(closeReceipt).not.toHaveBeenCalled()

    await user.keyboard('{Enter}')
    expect(choosers[1]).not.toBe(chooser)
  })

  it('goes to the Transactions page first', async () => {
    const { router } = await open('/wallets')
    act(() =>
      allCommands(useCommandStore.getState().groups)
        .find(({ id }) => id === 'scan-receipt')!
        .run(),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose files' }))
    await choose()
    fireEvent.click(dialogButton('Scan'))

    expect(hasFocus(await screen.findByRole('button', { name: 'Stop' }))).toBe(true)
  })

  it('sends one chosen file at once, with the names as they are typed', async () => {
    const { user } = await open()
    await start(user)

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(scans[0]!.given).toMatchObject({
      endpoint,
      files: [photo],
      names: { items: ['Milk'], products: [], categories: ['Food'], shops: ['Ak gaya'] },
    })
  })
})

describe('a running scan', () => {
  it('shows the seconds, and Stop ends the request and leaves nothing', async () => {
    const { user } = await scanning()
    expect(screen.getByText('0:00')).toBeTruthy()
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 65_000)
    await screen.findByText(/^1:0[56]$/, undefined, { timeout: 3000 })
    now.mockRestore()
    expect(quickLine()).toBeNull()
    expect(hasFocus(named('Stop'))).toBe(true)

    await user.keyboard('{Enter}')

    expect(scans[0]!.given.stop.aborted).toBe(true)
    expect(state()).toBeUndefined()
    await waitFor(() => expect(hasFocus(quickLine()!)).toBe(true))
    await scans[0]!.answer(undefined)
    expect(state()).toBeUndefined()
  })

  it('stops by its key, which the dialog of the keys lists', async () => {
    const { user } = await open()
    const listed = allCommands(useCommandStore.getState().groups).map(({ id }) => id)
    expect(listed).toEqual(expect.arrayContaining(['stop-scan', 'scan-again']))
    await start(user)

    await user.keyboard(`${prefix}z`)

    expect(state()).toBeUndefined()
  })

  it('ends its request when anything else takes it out, and a late reading does not show', async () => {
    await scanning()
    act(() => useScanQueue.setState({ queue: [] }))
    expect(scans[0]!.given.stop.aborted).toBe(true)

    // As a reader that had its reply already.
    await answerReady()
    expect(state()).toBeUndefined()
  })

  it('takes the place of the details and the selection', async () => {
    const { user } = await open()
    act(() => {
      useList.setState({ chosen: 'now' })
      useSelection.setState({ ids: ['now'] })
    })
    await start(user)

    expect(rightPane()).toEqual(['Add'])
    expect(useList.getState().chosen).toBeUndefined()
    expect(useSelection.getState().ids).toEqual([])
    expect(hasFocus(named('Stop'))).toBe(true)
  })

  it('closes the open receipt before anything is sent', async () => {
    stored.openReceipt = [
      {
        id: 'r1',
        date: '2026-12-10',
        walletId: 'cash',
        shopId: null,
        eventId: null,
        personIds: '[]',
        tagIds: '[]',
        note: '',
        printedTotal: null,
      },
    ]
    const { user } = await open()
    const closing = held<undefined>()
    vi.mocked(closeReceipt).mockReturnValue(closing.promise)
    await chooseInDialog(user)
    await user.keyboard('{Enter}')

    await waitFor(() => expect(state()).toBe('running'))
    expect(screen.queryByRole('complementary', { name: 'Receipt' })).toBeNull()
    expect(closeReceipt).toHaveBeenCalledOnce()
    expect(scans).toHaveLength(0)
    await closing.answer(undefined)
    await waitFor(() => expect(scans).toHaveLength(1))
  })

  it('leaves no command that enters by hand', async () => {
    const { user } = await scanning()
    for (const id of ['receipt', 'empty-row', 'repeat-row', 'date-back']) {
      expect(usable()).not.toContain(id)
    }
    await user.keyboard(`${prefix}1${prefix}n`)
    expect(hasFocus(named('Stop'))).toBe(true)
  })

  it('finishes with the endpoint it started with', async () => {
    await scanning()
    act(() => setEndpoint({ ...endpoint, model: '', connectionTest: null, imageTest: null }))
    expect(scans[0]!.given.stop.aborted).toBe(false)
    await answerReady()

    expect(scans).toHaveLength(1)
    expect(scans[0]!.given.endpoint).toEqual(endpoint)
    expect(state()).toBe('open')
  })
})

/** Whether the browser would ask. */
const asks = () => !dispatchEvent(new Event('beforeunload', { cancelable: true }))

describe('leaving the page', () => {
  it('asks while the scan runs, and not after Stop', async () => {
    const { user } = await open()
    expect(asks()).toBe(false)
    await start(user)
    expect(asks()).toBe(true)

    await user.keyboard('{Enter}')
    expect(state()).toBeUndefined()
    expect(asks()).toBe(false)
  })

  it('ends the request and asks nothing when a restore or an exit in another tab drops the scan', async () => {
    await scanning()
    act(() => {
      dropUnsavedWork()
      expect(asks()).toBe(false)
    })
    expect(scans[0]!.given.stop.aborted).toBe(true)
  })
})

it('can be accepted or discarded only once its proposal shows', async () => {
  const both = ['accept-scan', 'discard-scan']
  const usableOnes = () => usable().filter((id) => both.includes(id))
  const { user } = await scanning()
  expect(usableOnes()).toEqual([])
  await answerFailed()
  expect(usableOnes()).toEqual([])
  await user.keyboard('{Enter}')
  await waitFor(() => expect(scans).toHaveLength(2))
  await answerReady()
  expect(new Set(usableOnes())).toEqual(new Set(both))
})

it('is gone with its photo after Accept, whose receipt is the open one', async () => {
  const { user } = await scanning()
  await answerReady()
  vi.mocked(acceptProposal).mockImplementation(() => {
    stored.openReceipt = [acceptedReceipt]
    changed.tell()
    return Promise.resolve(acceptedId)
  })
  await accept(user)

  expect(await screen.findByRole('complementary', { name: 'Receipt' })).toBeTruthy()
  expect(useScanQueue.getState().queue).toEqual([])
  expect(useReceiptSwitch.getState().to).toBeUndefined()
  expect(closeReceipt).toHaveBeenCalledOnce()
})

describe('the reading', () => {
  it('shows as a proposal with the cursor on the first item', async () => {
    await scanning()
    await answerReady()

    expect(screen.getByText('Proposal, nothing saved yet')).toBeTruthy()
    expect(firstItem().textContent).toBe('Milk')
    expect(hasFocus(firstItem())).toBe(true)
    expect(shownScan(useScanQueue.getState())!.files).toEqual([photo])
  })

  it('keeps the scan running until the matches are read, and then takes the cursor', async () => {
    const matches = held<[]>()
    stored.readPrintedTexts.mockReturnValue(matches.promise)
    await scanning()
    await answerReady()
    await waitFor(() => expect(stored.readPrintedTexts).toHaveBeenCalledOnce())
    expect(proposedRows()).toBeNull()
    expect(hasFocus(named('Stop'))).toBe(true)

    await matches.answer([])
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
  })

  it('leaves the keyboard to a user who went to the photo while the matches were read', async () => {
    const matches = held<[]>()
    stored.readPrintedTexts.mockReturnValue(matches.promise)
    const { user } = await scanning()
    await answerReady()
    await waitFor(() => expect(stored.readPrintedTexts).toHaveBeenCalledOnce())
    await user.keyboard(`${prefix}1`)
    await matches.answer([])

    await waitFor(() => expect(state()).toBe('open'))
    expect(hasFocus(photoBox())).toBe(true)
  })

  it.each([
    ['Stop', (user: User) => user.keyboard('{Enter}')],
    ['a restore or an exit', () => act(dropUnsavedWork)],
  ])('does not show after %s while the matches were read', async (_, end) => {
    const matches = held<[]>()
    stored.readPrintedTexts.mockReturnValue(matches.promise)
    const { user } = await scanning()
    await answerReady()
    await waitFor(() => expect(stored.readPrintedTexts).toHaveBeenCalledOnce())
    await end(user)
    await matches.answer([])

    expect(state()).toBeUndefined()
    expect(quickLine()).toBeTruthy()
  })

  it.each([
    ['the matches', () => stored.readPrintedTexts.mockRejectedValue(new Error('disk'))],
    ['the lists', () => vi.mocked(readScanLists).mockRejectedValue(new Error('disk'))],
  ])('fails with a sentence when %s cannot be read', async (_, breakIt) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await scanning()
    breakIt()
    await answerReady()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('The app could not read its own data for the scan.')
    expect(hasFocus(named('Scan again'))).toBe(true)
  })

  it('is matched to the lists as they are when it comes', async () => {
    await scanning()
    stored.item = [{ id: 'new-milk', name: 'Milk' }]
    await answerReady()

    expect(openProposal(useScanQueue.getState())!.rows[0]).toMatchObject({ itemId: 'new-milk' })
  })

  it('takes the date and the wallet of the add pane where none was read', async () => {
    stored.settings = { ...stored.settings, 'add-pane-date': '2026-12-11' }
    await scanning()
    await scans[0]!.answer({ ok: true, reading: { ...reading, date: null } })

    expect(openProposal(useScanQueue.getState())!.header).toMatchObject({
      date: '2026-12-11',
      walletId: 'cash',
    })
  })

  it('leaves the keyboard in the search line on a phone, where the list is still there', async () => {
    asPhone()
    const { user } = await scanning()
    await user.keyboard(`${prefix}/air`)
    await answerReady()
    await user.keyboard('port')

    expect(searchLine().value).toBe('airport')
    expect(hasFocus(searchLine())).toBe(true)
    await user.keyboard(['{Escape}', prefix, 'n'].join(''))
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
  })

  it('waits behind the details', async () => {
    const { user } = await scanning()
    act(() => useList.setState({ chosen: 'now' }))
    await waitFor(() => expect(shownDetails()).toBeTruthy())
    await user.keyboard(`${prefix}2`)
    expect(hasFocus(detailsField())).toBe(true)
    await answerReady()

    expect(rightPane()).toEqual(['Transaction'])
    expect(hasFocus(detailsField())).toBe(true)
    await user.keyboard(`${prefix}n`)
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
  })

  it('leaves the keyboard in an open palette', async () => {
    const { user } = await scanning()
    await user.keyboard('{Control>}k{/Control}')
    const palette = await screen.findByRole('combobox', { name: 'Search commands' })
    expect(hasFocus(palette)).toBe(true)
    await answerReady()

    expect(hasFocus(palette)).toBe(true)
    expect(state()).toBe('open')
  })

  it('shows on coming back when it came while another page was open', async () => {
    const { router } = await scanning()
    await act(() => router.navigate({ to: '/wallets' }))
    expect(scans[0]!.given.stop.aborted).toBe(false)
    await answerReady()
    await act(() => router.navigate({ to: '/' }))

    expect(hasFocus(firstItem())).toBe(true)
  })

  it('still runs on coming back', async () => {
    const { router } = await scanning()
    await act(() => router.navigate({ to: '/wallets' }))
    await act(() => router.navigate({ to: '/' }))

    expect(hasFocus(named('Stop'))).toBe(true)
    expect(scans[0]!.given.stop.aborted).toBe(false)
  })
})

describe('a failed scan', () => {
  it('says why, and "Scan again" reads the same photo with the endpoint of now', async () => {
    const { user } = await scanning()
    await answerFailed()
    expect(screen.getByRole('alert').textContent).toContain('No answer came.')
    expect(hasFocus(named('Scan again'))).toBe(true)

    const other = { ...endpoint, model: 'reader-2' }
    act(() => setEndpoint(other))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(scans).toHaveLength(2))

    expect(scans[1]!.given).toMatchObject({ files: [photo], endpoint: other })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(hasFocus(named('Stop'))).toBe(true)
    await answerReady()
    expect(hasFocus(firstItem())).toBe(true)
  })

  it('says that no endpoint is set when "Scan again" has none', async () => {
    const { user } = await scanning()
    await answerFailed()
    act(() => setEndpoint(emptyEndpoint))
    await user.keyboard(`${prefix}g`)

    expect(messageText()).toBe('No scanning endpoint is set.')
    expect(state()).toBe('failed')
  })

  it('is removed, and what is typed by hand meanwhile stays', async () => {
    const { user } = await scanning()
    await answerFailed()
    expect(usable()).toEqual(expect.arrayContaining(['receipt', 'empty-row', 'scan-receipt']))
    await user.type(quickLine()!, '/taxi 20')
    const typedIn = quickLine()

    await user.click(named('Remove'))

    expect(state()).toBeUndefined()
    expect(quickLine()).toBe(typedIn)
    expect(quickLine()).toHaveProperty('value', '/taxi 20')
    expect(hasFocus(quickLine()!)).toBe(true)
  })

  it('leaves the keyboard where the user is', async () => {
    const { user } = await scanning()
    await user.keyboard(`${prefix}1`)
    await answerFailed()
    expect(hasFocus(photoBox())).toBe(true)
    expect(useNextFocus.getState().part).toBeUndefined()
  })
})

const files = (...names: string[]) =>
  names.map((name) => new File([name], name, { type: 'image/jpeg' }))
const sentNames = () => scans.map(({ given }) => given.files.map((file) => (file as File).name))
const states = () => useScanQueue.getState().queue.map((scan) => scan.state)
const rail = () => screen.queryByRole('region', { name: 'Scanned receipts' })
/** The text of each small picture. */
const railTexts = () =>
  within(within(rail()!).getAllByRole('list')[0]!)
    .getAllByRole('listitem')
    .map(({ textContent }) => textContent.replace(/ · .*/, ''))
async function accept(user: User) {
  letProposalBeSeen()
  await user.keyboard('{Meta>}{Enter}{/Meta}')
}

/** With each file as one receipt. */
async function scanningSeveral(...names: string[]) {
  const { user, router } = await open()
  await chooseInDialog(user, files(...names))
  await user.keyboard('{Enter}')
  await waitFor(() => expect(scans).toHaveLength(Math.min(3, names.length)))
  return { user, router }
}

/** A receipt with one row, whose printed text is the name of the file. */
const read = (at: number, extra: Partial<Reading> = {}) => {
  const [name] = sentNames()[at]!
  return scans[at]!.answer({
    ok: true,
    reading: {
      ...reading,
      lines: [{ ...reading.lines[0]!, printed_text: name!, suggestion: null }],
      ...extra,
    },
  })
}
const fail = (at: number) => scans[at]!.answer({ ok: false, reason: 'No answer came.' })
const item = () => firstItem().textContent

describe('several chosen files', () => {
  it('are listed by their names, and each is one receipt unless the user says so', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('part 10.jpg', 'part 2.jpg'))

    const listed = inScanDialog().getAllByRole('listitem')
    expect(listed.map(({ textContent }) => textContent)).toEqual([
      'Receipt 1part 2.jpgRemove',
      'Receipt 2part 10.jpgRemove',
    ])
    expect(inScanDialog().getByRole<HTMLInputElement>('checkbox').checked).toBe(false)
    await user.keyboard('{Enter}')

    await waitFor(() => expect(scans).toHaveLength(2))
    expect(scanDialog()).toBeNull()
    expect(sentNames()).toEqual([['part 2.jpg'], ['part 10.jpg']])
    await waitFor(() => expect(hasFocus(named('Stop'))).toBe(true))
  })

  it('are one request as one long receipt, in the order of the numbers in their names', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('part 10.jpg', 'part 2.jpg', 'part 1.jpg'))
    await user.click(inScanDialog().getByRole('checkbox', { name: 'These are one long receipt' }))
    await user.keyboard('{Enter}')

    await waitFor(() => expect(scans).toHaveLength(1))
    expect(sentNames()).toEqual([['part 1.jpg', 'part 2.jpg', 'part 10.jpg']])
    expect(rail()).toBeNull()
    await read(0)
    expect(states()).toEqual(['open'])
  })

  it('start nothing on Escape, and the keyboard goes back', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('a.jpg', 'b.jpg'))
    await user.keyboard('{Escape}')

    await waitFor(() => expect(scanDialog()).toBeNull())
    expect(states()).toEqual([])
    expect(closeReceipt).not.toHaveBeenCalled()
    await waitFor(() => expect(hasFocus(quickLine()!)).toBe(true))
  })

  it.each([[['a.jpg']], [['a.jpg', 'b.jpg']]])(
    'keep the value that was being typed in a row (%s)',
    async (names) => {
      const { user } = await open()
      await user.keyboard('{Alt>}r{/Alt}')
      await waitFor(() => expect(useGrid.getState().selected).toBeTruthy())
      await user.keyboard('{Enter}Milk')
      await chooseInDialog(user, files(...names))
      await user.click(dialogButton('Scan'))

      await waitFor(() => expect(scans).toHaveLength(names.length))
      expect(Object.values(useEntered.getState().empty)).toMatchObject([{ itemId: 'milk' }])
      expect(hasFocus(named('Stop'))).toBe(true)
    },
  )
})

const listedNames = () =>
  inScanDialog()
    .queryAllByRole('listitem')
    .map(({ textContent }) => textContent)
/** As the browser gives files dragged from a folder. */
const drop = (on: Element | Window, dropped: File[]) =>
  fireEvent.drop(on, { dataTransfer: { files: dropped, types: ['Files'] } })

const scanButton = () => screen.queryByRole('button', { name: 'Scan' })

describe('the "Scan" button', () => {
  it('opens the dialog, and the photo of a running scan takes its place', async () => {
    const { user } = await open()
    await user.click(scanButton()!)
    await waitFor(() => expect(hasFocus(dialogButton('Choose files'))).toBe(true))
    expect(choosers).toHaveLength(0)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(scanDialog()).toBeNull())

    await start(user)
    expect(scanButton()).toBeNull()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
  })

  it('shows its key while the app is armed', async () => {
    const { user } = await open()
    expect(scanButton()!.textContent.trim()).toBe('Scan')
    await user.keyboard(prefix)
    expect(scanButton()!.textContent.trim()).toBe('ScanM')
  })

  it('is not there without a ready endpoint', async () => {
    setEndpoint({ ...endpoint, imageTest: null })
    await open()
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
    expect(scanButton()).toBeNull()

    act(() => setEndpoint(endpoint))
    await waitFor(() => expect(scanButton()).toBeTruthy())
  })

  it('is not there before the database has answered, or without an active wallet', async () => {
    stored.isEndpointLate = true
    await open()
    expect(scanButton()).toBeNull()
    tearDownPage()

    stored.isEndpointLate = false
    stored.hasNoWallet = true
    await open()
    expect(scanButton()).toBeNull()
  })
})

const long = () =>
  inScanDialog().queryByRole<HTMLInputElement>('checkbox', { name: 'These are one long receipt' })

describe('the dialog of "Scan a receipt"', () => {
  it('lists dropped photos with those chosen, and scans nothing before "Scan"', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())

    drop(scanDialog()!, files('b.jpg', 'a.jpg'))
    await waitFor(() => expect(hasFocus(dialogButton('Scan'))).toBe(true))
    expect(listedNames()).toEqual(['Receipt 1a.jpgRemove', 'Receipt 2b.jpgRemove'])
    expect(
      inScanDialog().getByRole('checkbox', { name: 'These are one long receipt' }),
    ).toBeTruthy()

    await user.click(dialogButton('Choose files'))
    await choose(files('c.jpg'))
    drop(scanDialog()!, files('d.jpg'))
    await waitFor(() => expect(listedNames()).toHaveLength(4))
    expect(scans).toHaveLength(0)

    await user.click(dialogButton('Scan'))
    await waitFor(() => expect(scans).toHaveLength(3))
    expect(states()).toEqual(['running', 'running', 'running', 'waiting'])
  })

  it('takes a drop beside the dialog too, so the browser does not open the file', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())

    expect(drop(document.body, files('a.jpg'))).toBe(false)
    await waitFor(() => expect(listedNames()).toEqual(['Receipt 1a.jpgRemove']))
    const over = new Event('dragover', { bubbles: true, cancelable: true })
    Object.assign(over, { dataTransfer: { types: ['Files'] } })
    expect(fireEvent(document.body, over)).toBe(false)
  })

  it('leaves the drops of the page alone once it is closed', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(scanDialog()).toBeNull())

    expect(drop(document.body, files('a.jpg'))).toBe(true)
    expect(scanDialog()).toBeNull()
    expect(states()).toEqual([])
  })

  it('takes a file out with Remove, keeps the keyboard in the list, and forgets the long receipt below two files', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('a.jpg', 'b.jpg', 'c.jpg'))
    await user.click(long()!)

    await user.click(dialogButton('Remove b.jpg'))
    expect(listedNames()).toEqual(['Photo 1a.jpgRemove', 'Photo 2c.jpgRemove'])
    expect(hasFocus(dialogButton('Remove c.jpg'))).toBe(true)
    await user.click(dialogButton('Remove c.jpg'))
    expect(listedNames()).toEqual(['Receipt 1a.jpgRemove'])
    expect(long()).toBeNull()
    expect(hasFocus(dialogButton('Remove a.jpg'))).toBe(true)

    drop(scanDialog()!, files('d.jpg'))
    await waitFor(() => expect(hasFocus(dialogButton('Scan'))).toBe(true))
    expect(long()!.checked).toBe(false)

    await user.click(dialogButton('Remove d.jpg'))
    await user.click(dialogButton('Remove a.jpg'))
    expect(listedNames()).toEqual([])
    expect(dialogButton('Scan').disabled).toBe(true)
    expect(hasFocus(dialogButton('Choose files'))).toBe(true)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(scanDialog()).toBeNull())
    expect(states()).toEqual([])
  })

  it('lists a photo once when it is dropped again', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    const [photoA] = files('a.jpg')

    drop(scanDialog()!, [photoA!])
    drop(scanDialog()!, [photoA!, ...files('b.jpg')])
    await waitFor(() => expect(listedNames()).toHaveLength(2))
    expect(inScanDialog().queryByRole('status')).toBeNull()
  })

  it('leaves out what is no picture and says how many, but takes a HEIC with no type', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    const bill = new File(['bill'], 'bill.pdf', { type: 'application/pdf' })

    drop(scanDialog()!, [bill])
    await waitFor(() =>
      expect(inScanDialog().getByRole('status').textContent).toBe(
        '1 file was left out: not a picture.',
      ),
    )
    expect(listedNames()).toEqual([])
    expect(dialogButton('Scan').disabled).toBe(true)

    drop(scanDialog()!, [bill, new File(['heic'], 'IMG_1.HEIC'), bill])
    await waitFor(() => expect(listedNames()).toEqual(['Receipt 1IMG_1.HEICRemove']))
    expect(inScanDialog().getByRole('status').textContent).toBe(
      '2 files were left out: not pictures.',
    )

    drop(scanDialog()!, files('a.jpg'))
    await waitFor(() => expect(listedNames()).toHaveLength(2))
    expect(inScanDialog().queryByRole('status')).toBeNull()
  })

  it('opens empty again after Cancel', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('a.jpg'))
    await user.click(dialogButton('Cancel'))
    await waitFor(() => expect(scanDialog()).toBeNull())

    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    expect(listedNames()).toEqual([])
    expect(states()).toEqual([])
  })

  it('has no words about dropping on a phone', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}m`)
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    expect(inScanDialog().getByText(/Drop photos here/)).toBeTruthy()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(scanDialog()).toBeNull())

    asPhone()
    act(() =>
      allCommands(useCommandStore.getState().groups)
        .find(({ id }) => id === 'scan-receipt')!
        .run(),
    )
    await waitFor(() => expect(scanDialog()).toBeTruthy())
    expect(inScanDialog().queryByText(/Drop photos here/)).toBeNull()
    fireEvent.click(dialogButton('Choose files'))
    await choose(files('a.jpg'))
    await waitFor(() => expect(listedNames()).toEqual(['Receipt 1a.jpgRemove']))
  })

  it('closes with no question when the unsaved work is dropped', async () => {
    const { user } = await open()
    await chooseInDialog(user, files('a.jpg'))

    act(() => dropUnsavedWork())
    await waitFor(() => expect(scanDialog()).toBeNull())
    expect(states()).toEqual([])
  })
})

describe('the queue', () => {
  it('runs three at a time and the fourth once one is read', async () => {
    await scanningSeveral('1.jpg', '2.jpg', '3.jpg', '4.jpg')
    expect(states()).toEqual(['running', 'running', 'running', 'waiting'])
    expect(railTexts()).toEqual(['1.jpgreading', '2.jpgreading', '3.jpgreading', '4.jpgwaiting'])
    expect(sentNames()).toEqual([['1.jpg'], ['2.jpg'], ['3.jpg']])

    await read(1)
    await waitFor(() => expect(scans).toHaveLength(4))
    expect(sentNames()[3]).toEqual(['4.jpg'])
    await waitFor(() => expect(states()).toEqual(['running', 'open', 'running', 'running']))
    expect(item()).toBe('Create “2.jpg”')
  })

  it('shows the next ready one after Accept, and what runs when none is ready', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg', '3.jpg')
    await read(2)
    await waitFor(() => expect(item()).toBe('Create “3.jpg”'))
    await read(1)
    expect(states()).toEqual(['running', 'ready', 'open'])
    expect(item()).toBe('Create “3.jpg”')

    vi.mocked(acceptProposal).mockResolvedValue(acceptedId)
    await accept(user)
    await waitFor(() => expect(item()).toBe('Create “2.jpg”'))
    expect(states()).toEqual(['running', 'open'])
    expect(hasFocus(firstItem())).toBe(true)
    expect(acceptProposal).toHaveBeenCalledOnce()

    await accept(user)
    await waitFor(() => expect(states()).toEqual(['running']))
    expect(rail()).toBeNull()
    await waitFor(() => expect(hasFocus(named('Stop'))).toBe(true))
    await read(0)
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
  })

  it('does not accept the next one with a quick second press, by the key or the button', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await read(0)
    await read(1)
    vi.mocked(acceptProposal).mockResolvedValue(acceptedId)
    await accept(user)
    await waitFor(() => expect(item()).toBe('Create “2.jpg”'))

    await user.keyboard('{Meta>}{Enter}{/Meta}')
    await user.click(screen.getByRole('button', { name: /^Accept/ }))
    expect(acceptProposal).toHaveBeenCalledOnce()
    expect(states()).toEqual(['open'])

    await new Promise((resolve) => {
      setTimeout(resolve, 500)
    })
    await user.keyboard('{Meta>}{Enter}{/Meta}')
    await waitFor(() => expect(states()).toEqual([]))
    expect(acceptProposal).toHaveBeenCalledTimes(2)
  })

  it('shows the next ready one after Discard, with the cursor on its first row', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await read(0)
    await read(1)
    await user.click(named('Discard the scan'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Discard/ }))

    await waitFor(() => expect(item()).toBe('Create “2.jpg”'))
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(states()).toEqual(['open'])
  })

  it('goes on around a failure in the middle, which leaves the keyboard and the proposal', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg', '3.jpg')
    await read(0)
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
    await user.keyboard('{Enter}te')
    const editor = screen.getByRole<HTMLInputElement>('textbox', { name: 'Edit item' })
    await fail(1)
    await read(2)

    expect(states()).toEqual(['open', 'failed', 'ready'])
    expect(railTexts()).toEqual(['1.jpgshown', '2.jpgfailed', '3.jpgready'])
    expect(within(rail()!).getByText(/No answer came\./)).toBeTruthy()
    expect(hasFocus(editor)).toBe(true)
    expect(editor.value).toBe('te')

    await user.click(named('Scan again: 2.jpg'))
    await waitFor(() => expect(scans).toHaveLength(4))
    expect(scans[3]!.given.files).toEqual(scans[1]!.given.files)
    expect(states()).toEqual(['open', 'running', 'ready'])
    expect(hasFocus(photoBox())).toBe(true)

    await fail(3)
    await user.click(named('Remove: 2.jpg'))
    expect(states()).toEqual(['open', 'ready'])
    expect(hasFocus(photoBox())).toBe(true)
  })

  it('stops only the one that shows', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg', '3.jpg', '4.jpg')
    await user.keyboard('{Enter}')

    await waitFor(() => expect(scans).toHaveLength(4))
    expect(scans.map(({ given }) => given.stop.aborted)).toEqual([true, false, false, false])
    expect(railTexts()).toEqual(['2.jpgreading', '3.jpgreading', '4.jpgreading'])
    expect(hasFocus(named('Stop'))).toBe(true)
    await scans[0]!.answer(undefined)
    expect(states()).toEqual(['running', 'running', 'running'])
  })

  it('takes more receipts while a proposal shows, and nothing else changes', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await read(0)
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
    vi.mocked(closeReceipt).mockClear()
    await chooseInDialog(user, files('3.jpg'))
    await user.keyboard('{Enter}')

    await waitFor(() => expect(scans).toHaveLength(3))
    expect(states()).toEqual(['open', 'running', 'running'])
    expect(hasFocus(firstItem())).toBe(true)

    await chooseInDialog(user, files('4.jpg', '5.jpg'))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(scans).toHaveLength(4))
    expect(states()).toEqual(['open', 'running', 'running', 'running', 'waiting'])
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
    expect(closeReceipt).not.toHaveBeenCalled()
  })

  it('sends one that waited to the endpoint that is set when it starts', async () => {
    await scanningSeveral('1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg')
    const other = { ...endpoint, model: 'reader-2' }
    act(() => setEndpoint(other))
    await read(0)
    await waitFor(() => expect(scans).toHaveLength(4))
    expect(scans.map(({ given }) => given.endpoint.model)).toEqual([
      'reader-1',
      'reader-1',
      'reader-1',
      'reader-2',
    ])

    act(() => setEndpoint(emptyEndpoint))
    await read(1)
    await waitFor(() => expect(states()[4]).toBe('failed'))
    expect(within(rail()!).getByText(/No scanning endpoint is set\./)).toBeTruthy()
    expect(scans).toHaveLength(4)
  })

  it('asks before leaving until only failed ones are left, and is dropped whole', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg', '3.jpg', '4.jpg')
    await fail(0)
    await waitFor(() => expect(scans).toHaveLength(4))
    await read(1)
    expect(asks()).toBe(true)
    act(() => {
      dropUnsavedWork()
      expect(asks()).toBe(false)
    })
    expect(scans.slice(2).map(({ given }) => given.stop.aborted)).toEqual([true, true])
    expect(states()).toEqual([])

    await chooseInDialog(user, files('5.jpg', '6.jpg'))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(scans).toHaveLength(6))
    await fail(4)
    expect(asks()).toBe(true)
    await fail(5)
    expect(asks()).toBe(false)
  })

  it('says each failure in the add pane once all have failed, and the page is back after the last', async () => {
    const { user } = await open()
    act(() => useList.setState({ month: '2026-10' }))
    await chooseInDialog(user, files('1.jpg', '2.jpg'))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(scans).toHaveLength(2))
    await fail(1)
    expect(screen.queryByRole('alert')).toBeNull()
    await fail(0)

    expect(screen.getByRole('alert').textContent).toContain('The scan of 1.jpg failed')
    expect(hasFocus(named('Scan again'))).toBe(true)
    await user.click(named('Remove'))
    expect(screen.getByRole('alert').textContent).toContain('The scan failed')
    expect(rail()).toBeNull()
    await user.click(named('Remove'))

    expect(states()).toEqual([])
    expect(screen.queryByRole('region', { name: 'Receipt photo' })).toBeNull()
    expect(useList.getState().month).toBe('2026-10')
  })

  it('goes on when one cannot be shown', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { user } = await scanningSeveral('1.jpg', '2.jpg', '3.jpg')
    await read(0)
    await read(1)
    await read(2)
    const lists = await readScanLists()
    vi.mocked(readScanLists)
      // Accept reads them too, for its check.
      .mockResolvedValueOnce(lists)
      .mockRejectedValueOnce(new Error('disk'))
      .mockResolvedValue(lists)
    vi.mocked(acceptProposal).mockResolvedValue(acceptedId)
    await accept(user)

    await waitFor(() => expect(item()).toBe('Create “3.jpg”'))
    expect(states()).toEqual(['failed', 'open'])
    expect(hasFocus(firstItem())).toBe(true)
  })

  it('shows the rows and not the photo of the next one on a phone', async () => {
    asPhone()
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    expect(rail()).toBeTruthy()
    await read(0)
    await read(1)
    await user.click(named('Discard the scan'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Discard/ }))

    await waitFor(() => expect(item()).toBe('Create “2.jpg”'))
    expect(screen.getByRole<HTMLInputElement>('radio', { name: 'Rows' }).checked).toBe(true)
    await waitFor(() => expect(hasFocus(firstItem())).toBe(true))
  })

  it('starts the photo of the next receipt unzoomed, and the keyboard stays in it', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await user.keyboard(`${prefix}1${prefix}=`)
    expect(screen.getByRole('status', { name: 'Zoom' }).textContent).toBe('150%')
    await fail(0)

    expect(screen.getByRole('status', { name: 'Zoom' }).textContent).toBe('100%')
    expect(hasFocus(photoBox())).toBe(true)
  })
})

describe('two receipts with the same new names', () => {
  const twice = { shop: 'Yimpaş', lines: [{ ...reading.lines[0]!, suggestion: null }] }

  it('make them once: the second has them, and the match of the first', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await read(0, twice)
    await read(1, twice)
    await waitFor(() => expect(item()).toBe('Create “SUT 1L”'))
    const shop = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Shop' }).value
    expect(shop()).toBe('Create “Yimpaş”')

    // As the real one, which makes both names and keeps the printed text.
    vi.mocked(acceptProposal).mockImplementation(() => {
      stored.item = [...stored.item, { id: 'made-item', name: 'SUT 1L' }]
      stored.shop = [...stored.shop, { id: 'made-shop', name: 'Yimpaş' }]
      stored.readPrintedTexts.mockImplementation((shopId) =>
        Promise.resolve(
          shopId === 'made-shop'
            ? [
                {
                  printedText: 'SUT 1L',
                  itemId: 'made-item',
                  productId: null,
                  categoryId: 'food',
                  unitId: null,
                  sizeQuantity: null,
                  sizeUnitId: null,
                },
              ]
            : [],
        ),
      )
      changed.tell()
      return Promise.resolve(acceptedId)
    })
    await accept(user)

    await waitFor(() => expect(item()).toBe('SUT 1L'))
    expect(shop()).toBe('Yimpaş')
    expect(screen.queryByText(/to check/)).toBeNull()
    await accept(user)
    await waitFor(() => expect(acceptProposal).toHaveBeenCalledTimes(2))
    const [header, rows] = vi.mocked(acceptProposal).mock.calls[1]!
    expect(header.shopId).toBe('made-shop')
    expect(header.newNames).toBeUndefined()
    expect(rows).toMatchObject([{ itemId: 'made-item', newNames: undefined, categoryId: 'food' }])
  })

  it('keep a shop that is still being made out of the next proposal', async () => {
    const { user } = await scanningSeveral('1.jpg', '2.jpg')
    await read(0)
    await read(1)
    const making = held<object>()
    vi.mocked(resolveNewNames).mockReturnValueOnce(making.promise)
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Shop' })
    await user.click(field)
    await user.keyboard('Bazar{Enter}')
    await user.click(named('Discard the scan'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Discard/ }))
    await making.answer({ shopId: 'made-bazar' })

    await waitFor(() => expect(item()).toBe('Create “2.jpg”'))
    expect(openProposal(useScanQueue.getState())!.header.shopId).toBe('ak-gaya')
  })
})

it('counts an accepted receipt among the closed ones once the next has taken its place', async () => {
  const { user } = await scanningSeveral('1.jpg', '2.jpg')
  await read(0)
  await read(1)
  const secondId = '00000000-0000-4000-8000-000000000002'
  vi.mocked(acceptProposal).mockResolvedValueOnce(acceptedId).mockResolvedValueOnce(secondId)
  await accept(user)
  await waitFor(() => expect(item()).toBe('Create “2.jpg”'))
  expect(useReceiptSwitch.getState().to?.id).toBeUndefined()
  await accept(user)
  await waitFor(() => expect(states()).toEqual([]))
  expect(useEntered.getState().receipts).toEqual([acceptedId, secondId])
})
