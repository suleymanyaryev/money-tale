import {
  changed,
  hasFocus,
  held,
  letProposalBeSeen,
  listed,
  open,
  prefix,
  stored,
  tearDownPage,
  type User,
} from './search-page-setup'
import {
  acceptedId,
  acceptedReceipt,
  answerFailed,
  answerReady,
  photo,
  setUpScanning,
} from './scan-page-setup'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { acceptProposal } from '@/db/proposals'
import { scanReceipt, showablePhoto } from '@/features/scanning'
import { usableCommands, useCommandStore } from '@/shared/commands/commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { asPhone } from '@/shared/ui/test-phone'
import { useList } from '../stores/list'
import { shownScan, useScanQueue } from '../stores/scan-queue'
import { useSelection } from '../stores/selection'
import { scanReceipts } from '../utils/run-scan'

const second = new File(['more'], 'second.jpg', { type: 'image/jpeg' })
/** The addresses of the photos on the page, in the order they were made. */
let addresses: string[]

beforeEach(() => {
  setUpScanning()
  addresses = []
  vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
    const address = `blob:${(file as File).name}`
    addresses.push(address)
    return address
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation((address) => {
    addresses = addresses.filter((one) => one !== address)
  })
  vi.mocked(showablePhoto).mockReset()
  vi.mocked(showablePhoto).mockImplementation((file) => Promise.resolve(file))
})
afterEach(() => {
  tearDownPage()
  vi.restoreAllMocks()
})

const usable = () => usableCommands(useCommandStore.getState().groups).map(({ id }) => id)
const named = (name: string) => screen.getByRole('button', { name })
const photoBox = () => screen.queryByRole('region', { name: 'Receipt photo' })
const images = () => within(photoBox()!).queryAllByRole('img', { hidden: true })
const days = () => screen.queryByRole('region', { name: 'Transactions' })
const zoom = () => screen.getByRole('status', { name: 'Zoom' }).textContent
const grid = () => screen.queryByRole('grid', { name: 'Proposed rows' })
const activePane = () => usePaneStore.getState().activeName
// eslint-disable-next-line testing-library/no-node-access
const scroller = () => days()!.querySelector('[data-scroll-viewport]')!

async function scan(files = [photo]) {
  const before = vi.mocked(scanReceipt).mock.calls.length
  act(() => {
    void scanReceipts([files], { date: '2026-12-17', walletId: 'cash' })
  })
  await waitFor(() => expect(scanReceipt).toHaveBeenCalledTimes(before + 1))
}
async function scanning(files?: File[]) {
  const page = await open()
  await scan(files)
  return page
}
describe('the photo in the place of the list', () => {
  it('shows before the reply, while the proposal is open and after a failure', async () => {
    await scanning()
    expect(images().map((image) => image.getAttribute('src'))).toEqual(['blob:receipt.jpg'])
    expect(days()).toBeNull()
    expect(screen.queryByText('1 of 1')).toBeNull()

    await answerReady()
    expect(photoBox()).toBeTruthy()
    expect(days()).toBeNull()

    act(() => useScanQueue.setState({ queue: [] }))
    await scan()
    await answerFailed()
    expect(photoBox()).toBeTruthy()
  })

  it('shows two photos under each other, each with its number', async () => {
    await scanning([photo, second])
    expect(images().map((image) => image.getAttribute('src'))).toEqual([
      'blob:receipt.jpg',
      'blob:second.jpg',
    ])
    expect(screen.getByText('1 of 2')).toBeTruthy()
    expect(screen.getByText('2 of 2')).toBeTruthy()
  })

  it('says when the browser cannot show a file', async () => {
    await scanning()
    fireEvent.error(images()[0]!)
    expect(screen.getByText('This photo cannot be shown here.')).toBeTruthy()
  })

  it('is pane 1, which keeps Tab inside, and pane 2 is the grid again', async () => {
    const { user } = await scanning()
    await answerReady()
    const cell = within(grid()!).getAllByRole('gridcell')[0]!
    expect(hasFocus(cell)).toBe(true)
    await user.keyboard(`${prefix}1`)
    expect(activePane()).toBe('photo')
    expect(hasFocus(photoBox()!)).toBe(true)

    await user.tab()
    expect(hasFocus(named('Zoom out'))).toBe(true)
    await user.tab()
    expect(hasFocus(named('Zoom in'))).toBe(true)
    await user.tab()
    expect(hasFocus(photoBox()!)).toBe(true)

    await user.keyboard(`${prefix}2`)
    expect(hasFocus(cell)).toBe(true)
  })

  it('is zoomed by its keys in its own pane, and by its buttons, between 100% and 300%', async () => {
    const { user } = await scanning()
    await user.keyboard(`${prefix}=`)
    expect(zoom()).toBe('100%')

    await user.keyboard(`${prefix}1${prefix}=${prefix}+`)
    expect(zoom()).toBe('200%')
    await user.keyboard(`${prefix}-`)
    expect(zoom()).toBe('150%')

    for (let press = 0; press < 5; press++) {
      await user.click(named('Zoom in'))
    }
    expect(zoom()).toBe('300%')
    expect(usable()).not.toContain('zoom-in')
    expect(usable()).toContain('zoom-out')
  })

  it('has the key of Stop', async () => {
    const { user } = await scanning()
    await user.keyboard(`${prefix}1${prefix}z`)
    expect(useScanQueue.getState().queue).toEqual([])
    await waitFor(() => expect(activePane()).toBe('quick line'))
  })
})

describe('a photo that has to be decoded first', () => {
  it('shows once it is decoded, and says when it cannot be', async () => {
    const decoding = held<Blob>()
    vi.mocked(showablePhoto).mockReturnValueOnce(decoding.promise)
    vi.mocked(showablePhoto).mockRejectedValueOnce(new Error('no decoder'))
    await scanning([photo, second])
    expect(addresses).toEqual([])
    expect(await screen.findByText('This photo cannot be shown here.')).toBeTruthy()

    await decoding.answer(new File([], 'decoded.jpg'))
    expect(addresses).toEqual(['blob:decoded.jpg'])
  })

  it('makes no address when the scan ended meanwhile', async () => {
    const decoding = held<Blob>()
    vi.mocked(showablePhoto).mockReturnValueOnce(decoding.promise)
    const { user } = await scanning()
    await user.click(named('Stop'))
    await decoding.answer(new File([], 'decoded.jpg'))
    expect(vi.mocked(URL).createObjectURL).not.toHaveBeenCalled()
  })
})

describe('the photo is gone, and the list is back', () => {
  const ends: [string, () => Promise<void>, (user: User) => Promise<void>][] = [
    ['Stop', () => Promise.resolve(), (user) => user.click(named('Stop'))],
    ['"Remove"', answerFailed, (user) => user.click(named('Remove'))],
    [
      'Discard',
      answerReady,
      async (user) => {
        await user.click(named('Discard the scan'))
        await user.click(
          within(screen.getByRole('dialog')).getByRole('button', { name: /^Discard/ }),
        )
      },
    ],
  ]

  it.each(ends)('after %s, where the list was scrolled', async (_, until, end) => {
    const { user } = await open()
    act(() => useList.setState({ month: '2026-10' }))
    scroller().scrollTop = 340
    await scan()
    await until()
    await end(user)

    expect(photoBox()).toBeNull()
    expect(addresses).toEqual([])
    expect(scroller().scrollTop).toBe(340)
    expect(useList.getState().month).toBe('2026-10')
  })

  it('after Accept, at the day of the accepted receipt', async () => {
    const { user } = await open()
    act(() => useList.setState({ month: '2026-10' }))
    scroller().scrollTop = 340
    await scan()
    await answerReady()
    vi.mocked(acceptProposal).mockImplementation(() => {
      stored.openReceipt = [acceptedReceipt]
      changed.tell()
      return Promise.resolve(acceptedId)
    })
    letProposalBeSeen()
    await user.keyboard('{Meta>}{Enter}{/Meta}')

    await waitFor(() => expect(days()).toBeTruthy())
    expect(addresses).toEqual([])
    expect(useList.getState()).toMatchObject({ month: undefined, placeBeforeScan: undefined })
    expect(scroller().scrollTop).toBe(0)
  })

  it('goes to a line that was typed by hand after a failure', async () => {
    const { user } = await open()
    act(() => useList.setState({ month: '2026-10' }))
    await scan()
    await answerFailed()
    await user.keyboard('{Alt>}]{/Alt}')
    await user.click(named('Remove'))
    expect(useList.getState().month).toBeUndefined()
  })
})

const kept = () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, stored.settings])

it('writes the photo to no storage', async () => {
  await open()
  const before = kept()
  await scan()
  await answerReady()
  expect(kept()).toBe(before)
})

const ofList = new Set([
  'search',
  'advanced-search',
  'to-finish',
  'export-matches',
  'list-wallet',
  'previous-month',
  'next-month',
  'select-all',
  'change-selection',
  'delete-selection',
  'clear-selection',
  'open-details',
  'delete-transaction',
])

it('leaves no command of the list, also on another page', async () => {
  const { router } = await open()
  act(() => useList.setState({ focusedRow: 'now' }))
  await scan()
  act(() => useSelection.setState({ ids: ['now'] }))
  act(() => usePaneStore.setState({ activeNumber: 1, activeName: 'photo' }))
  expect(usable().filter((id) => ofList.has(id))).toEqual([])

  act(() => useSelection.setState({ ids: [] }))
  await act(() => router.navigate({ to: '/wallets' }))
  expect(usable().filter((id) => ofList.has(id))).toEqual([])

  act(() => useScanQueue.setState({ queue: [] }))
  expect(usable()).toEqual(expect.arrayContaining(['search', 'to-finish', 'select-all']))
})

it('leaves a search in the address, which shows again after', async () => {
  const { router, user } = await open('/?text=airport')
  const address = router.state.location.href
  expect(usable()).toContain('export-matches')
  await scan()
  expect(usable()).not.toContain('export-matches')
  expect(router.state.location.href).toBe(address)

  await user.click(named('Stop'))
  expect(listed()).toEqual(['airport', 'gym'])
})

const tab = (name: string) => screen.queryByRole<HTMLInputElement>('radio', { name })

describe('below the desktop width', () => {
  beforeEach(asPhone)

  it('shows the photo with Stop, and then the rows with the photo as the other tab', async () => {
    const { user } = await scanning()
    expect(photoBox()).toBeTruthy()
    expect(named('Stop')).toBeTruthy()
    expect(tab('Photo')).toBeNull()

    await answerReady()
    expect(tab('Rows')!.checked).toBe(true)

    await user.click(tab('Photo')!)
    expect(tab('Photo')!.checked).toBe(true)
    expect(activePane()).toBe('photo')
    expect(usable()).not.toContain('accept-scan')

    await user.click(tab('Rows')!)
    expect(tab('Rows')!.checked).toBe(true)
    expect(activePane()).toBe('add')
    expect(usable()).toContain('accept-scan')
  })

  it('goes from the photo to the rows when the proposal comes', async () => {
    const { user } = await scanning()
    await user.keyboard(`${prefix}1`)
    expect(activePane()).toBe('photo')
    await answerReady()
    expect(tab('Rows')!.checked).toBe(true)
    await waitFor(() => expect(activePane()).toBe('add'))
  })

  it('has both tabs under the keys of the panes', async () => {
    const { user } = await scanning()
    await answerReady()
    await user.keyboard(`${prefix}1`)
    expect(tab('Photo')!.checked).toBe(true)
    expect(activePane()).toBe('photo')
    await user.keyboard(`${prefix}2`)
    expect(tab('Rows')!.checked).toBe(true)
    expect(activePane()).toBe('add')
  })

  it('goes back to the list and keeps the proposal, and the commands of the list work', async () => {
    const { user } = await scanning()
    await answerReady()
    await user.click(tab('Photo')!)
    await user.click(named('Back to the list'))

    expect(useList.getState().paneOpen).toBe(false)
    expect(shownScan(useScanQueue.getState())?.state).toBe('open')
    expect(usable()).toEqual(expect.arrayContaining(['search', 'next-month', 'select-all']))
    await user.keyboard(`${prefix}1`)
    expect(activePane()).toBe('list')

    await user.keyboard(`${prefix}n`)
    expect(tab('Rows')!.checked).toBe(true)
  })

  it('keeps a failure on the tab where it is said', async () => {
    await scanning()
    await answerFailed()
    expect(tab('Rows')!.checked).toBe(true)
  })
})
