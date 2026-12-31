import {
  NoObserver,
  type Row,
  type User,
  change,
  changed,
  chipTexts,
  chips,
  comeBack,
  exchange,
  focused,
  hasFocus,
  line,
  list,
  listed,
  open,
  prefix,
  receipt,
  receiptLine,
  row,
  search,
  selected,
  setUpPage,
  shownDetails,
  stored,
  tearDownPage,
  transactionId,
} from './search-page-setup'
import { act, screen, waitFor, within } from '@testing-library/react'
import { pick, shownIn } from '@/shared/ui/test-pick'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(setUpPage)
afterEach(tearDownPage)

const total = () => {
  const card = within(screen.getByRole('region', { name: 'Total of the matches' }))
  return {
    count: screen.getByText(/^\d+ match(es)?$/).textContent,
    sums: card.getAllByRole('definition').map(({ textContent }) => textContent),
    net: card.getByText(/^Net/).textContent,
  }
}

const details = () => within(screen.getByRole('region', { name: 'Transaction' }))

/** The first row of a transaction. */
const theRow = () =>
  within(list())
    .getAllByRole('button')
    .find(({ id }) => transactionId.test(id))!

const marked = (id: string, date: string, extra?: Partial<Row>) =>
  row(id, date, `about ${id}`, { toFinish: 1, ...extra })

/** Clears or sets the mark in the details of the row with the keyboard, and goes back. */
async function switchMark(user: ReturnType<typeof userEvent.setup>) {
  act(() => useDetails.setState({ field: 'finish' }))
  await user.keyboard('{Enter}{Enter}')
}

function deleteForReal() {
  stored.deleteMany.mockReset()
  stored.deleteMany.mockImplementation((ids: string[]) => {
    stored.rows = stored.rows.filter((one) => !ids.includes(one.id))
    changed.tell()
    return Promise.resolve({ transactions: ids.map((id) => ({ row: { id } })), transfers: [] })
  })
}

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
    expect(screen.queryByRole('region', { name: 'Month flows' })).toBeNull()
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

  it('has its reason shown alone when another cannot be read either', async () => {
    const { user } = await search('/zebra #gone ')
    expect(within(list()).getByRole('status').textContent).toBe('No category “zebra”.')
    await user.clear(line())
    await user.keyboard('#gone ')
    expect(within(list()).getByRole('status').textContent).toBe('No tag “gone”.')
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

const walletShown = () => screen.getByRole('combobox', { name: 'Wallet shown' })
const months = () =>
  within(screen.getByRole('group', { name: 'Month' })).getAllByRole<HTMLButtonElement>('button')
const pressedMonths = () =>
  months()
    .filter((month) => month.getAttribute('aria-pressed') === 'true')
    .map(({ textContent }) => textContent)

const expectListUntouched = () => {
  expect(selected()).toBeUndefined()
  expect(useList.getState().chosen).toBeUndefined()
  expect(chipTexts()).toEqual(['“airport”'])
}

describe('above the list', () => {
  it('stays as it was when a search starts', async () => {
    stored.settings = { 'list-wallet': 'usd' }
    const { user } = await open()
    const balance = screen.getByLabelText('Balance shown').textContent
    expect(balance).toBe('0.00 USD')
    await user.keyboard(`${prefix}/`)
    await user.keyboard('airport')
    expect(screen.getByText('0 matches')).toBeTruthy()
    expect(shownIn(walletShown())).toBe('Dollars')
    expect(screen.getByLabelText('Balance shown').textContent).toBe(balance)
    expect(screen.getAllByRole('button', { name: 'Add' })).toHaveLength(1)
    expect(months()).toHaveLength(3)
  })

  it('keeps the balance of the wallet shown when a filter names another wallet', async () => {
    stored.settings = { 'list-wallet': 'usd' }
    await search('$cash ')
    expect(listed()).toEqual(['now', 'airport', 'station'])
    expect(screen.getByLabelText('Balance shown').textContent).toBe('0.00 USD')
    expect(total().net).toContain('TMT')
  })

  it('has the wallet and Add, the search, the filters, the balance and the months, in this order', async () => {
    await search('/taxi ')
    const parts = [
      walletShown(),
      screen.getByRole('button', { name: 'Add' }),
      line(),
      screen.getByRole('list', { name: 'Filters' }),
      screen.getByLabelText('Balance shown'),
      screen.getByRole('group', { name: 'Month' }),
      screen.getByText('3 matches'),
      screen.getByRole('region', { name: 'Total of the matches' }),
    ]
    const inPage = parts.toSorted((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    expect(inPage).toEqual(parts)
  })

  it('has month buttons that do nothing during a search, with the month come from marked', async () => {
    useList.setState({ month: '2026-11' })
    const { user } = await search('airport{Enter}')
    expect(months().every(({ disabled }) => disabled)).toBe(true)
    expect(pressedMonths()).toEqual(['Last month'])
    await user.keyboard('[[]')
    await user.keyboard(`${prefix}[[`)
    await user.keyboard(`${prefix}]`)
    expect(pressedMonths()).toEqual(['Last month'])
    expect(listed()).toEqual(['airport', 'gym'])

    await user.keyboard('{Escape}')
    expect(months().some(({ disabled }) => disabled)).toBe(false)
    expect(pressedMonths()).toEqual(['Last month'])
  })

  it('takes another wallet during a search, which shows once the search is cleared', async () => {
    stored.rows = [...stored.rows, row('hotel', '2026-12-16', 'Hotel', { walletId: 'usd' })]
    const { user } = await search('airport{Enter}')
    await user.keyboard(`${prefix}v`)
    expect(hasFocus(walletShown())).toBe(true)
    await pick(user, walletShown(), /Dollars/)
    expect(shownIn(walletShown())).toBe('Dollars')
    expect(listed()).toEqual(['airport', 'gym'])
    expect(chipTexts()).toEqual(['“airport”'])
    expect(stored.settings).toMatchObject({ 'list-wallet': 'usd', 'add-pane-wallet': 'usd' })

    await user.click(chips()[0]!)
    expect(listed()).toEqual(['hotel'])
  })

  it('keeps the keys of the wallet select from the list, closed and open', async () => {
    const { user } = await search('airport{Enter}')
    await user.keyboard(`${prefix}v`)
    for (const key of ['x', 'j', '{Escape}']) {
      await user.keyboard(key)
      expectListUntouched()
    }
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(hasFocus(screen.getByRole('option', { name: /All/ }))).toBe(true))
    for (const key of ['x', 'j', '{ArrowDown}', '{Escape}']) {
      await user.keyboard(key)
      expectListUntouched()
    }
  })
})

describe('a search with one wallet shown', () => {
  beforeEach(() => {
    stored.settings = { 'list-wallet': 'cash' }
    stored.rows.splice(2, 0, row('hotel', '2026-09-16', 'Airport hotel', { walletId: 'usd' }))
  })

  it('starts in that wallet, from the first typed letter on', async () => {
    const { user } = await search('airport')
    expect(chipTexts()).toEqual(['$Cash'])
    expect(listed()).toEqual(['airport'])
    await user.keyboard('{Enter}')
    expect(chipTexts()).toEqual(['$Cash', '“airport”'])
    expect(listed()).toEqual(['airport'])
  })

  it.each([
    ['a name and a space', '/taxi ', ['$Cash', '/Taxi']],
    ['a name and Enter', '/taxi{Enter}', ['$Cash', '/Taxi']],
    ['a limit and Enter', '>5{Enter}', ['$Cash', '>5']],
    ['another wallet', '$dollars ', ['$Cash', '$Dollars']],
    ['the same wallet', '$cash ', ['$Cash']],
  ])('starts there with %s', async (_name, typed, expected) => {
    await search(typed)
    expect(chipTexts()).toEqual(expected)
  })

  it.each(['{Enter}', '/taksi{Enter}', '/taksi '])('does not start with %s', async (typed) => {
    await search(typed)
    expect(chipTexts()).toEqual([])
    expect(listed()).toEqual(['now'])
  })

  it('is of every wallet once the chip is removed, which no other filter brings back', async () => {
    const { user } = await search('airport{Enter}')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    expect(listed()).toEqual(['airport', 'hotel', 'gym'])
    await comeBack(user, '/taxi {Enter}')
    expect(chipTexts()).toEqual(['“airport”', '/Taxi'])
    expect(listed()).toEqual(['airport', 'hotel'])
  })

  it('does not get the chip back when it is removed before the text is entered', async () => {
    const { user } = await search('airport')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    await comeBack(user, ' h{Enter}')
    expect(chipTexts()).toEqual(['“airport h”'])
    expect(listed()).toEqual(['hotel'])
  })

  it('does not get the removed chip back while the only word is retyped, but after the line is left', async () => {
    const { user } = await search('airport')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    await user.clear(line())
    await user.keyboard('station')
    expect(chipTexts()).toEqual([])
    await user.keyboard('{Escape}{Escape}')
    await comeBack(user, 'station')
    expect(chipTexts()).toEqual(['$Cash'])
  })

  it.each([
    ['Backspace', '{Backspace}{Backspace}'],
    ['Esc', '{Escape}'],
  ])('is over when its first text is erased with %s, and can start again', async (_name, keys) => {
    const { user } = await search('ai')
    expect(chipTexts()).toEqual(['$Cash'])
    await user.keyboard(keys)
    expect(chipTexts()).toEqual([])
    expect(months().some(({ disabled }) => disabled)).toBe(false)
    await user.keyboard('station')
    expect(chipTexts()).toEqual(['$Cash'])
  })

  it('keeps the chip when text is erased after another filter was entered and removed', async () => {
    const { user } = await search('airport{Enter}')
    await user.click(screen.getByRole('button', { name: 'Remove “airport”' }))
    await user.click(line())
    await user.keyboard('x{Backspace}')
    expect(chipTexts()).toEqual(['$Cash'])
  })

  it('keeps a filter typed after the chip was removed when the text is erased', async () => {
    const { user } = await search('ai')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    await user.click(line())
    await user.keyboard('{End} /taxi ')
    await user.clear(line())
    expect(chipTexts()).toEqual(['/Taxi'])
  })

  it('gets the chip again when the next search starts', async () => {
    const { user } = await search('airport{Enter}')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    await user.keyboard('{Escape}')
    await comeBack(user, '{Escape}')
    await user.keyboard('{Escape}')
    expect(chipTexts()).toEqual([])
    await comeBack(user, 'station{Enter}')
    expect(chipTexts()).toEqual(['$Cash', '“station”'])
  })

  it('gets the chip again after a link to the page has dropped the filters', async () => {
    const { user, router } = await search('airport{Enter}')
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    await user.keyboard('{Escape}{Escape}')
    await act(() => router.navigate({ to: '/' }))
    expect(chipTexts()).toEqual([])
    await comeBack(user, 'station')
    expect(chipTexts()).toEqual(['$Cash'])
  })

  it.each(['airport', '/taxi ', '/taxi', '>5'])(
    'has only what was typed after %s and Shift+Enter',
    async (typed) => {
      const { user } = await search(typed)
      await user.keyboard('{Shift>}{Enter}{/Shift}')
      expect(chipTexts()).toHaveLength(1)
      expect(chipTexts()).not.toContain('$Cash')
    },
  )

  it('has the same chips and matches when another wallet is chosen above the list', async () => {
    const { user } = await search('airport{Enter}')
    await pick(user, walletShown(), /Dollars/)
    expect(chipTexts()).toEqual(['$Cash', '“airport”'])
    expect(listed()).toEqual(['airport'])
    await user.click(screen.getByRole('button', { name: 'Remove $Cash' }))
    expect(shownIn(walletShown())).toBe('Dollars')
  })

  it('is of every wallet with all wallets shown', async () => {
    stored.settings = { 'list-wallet': '' }
    await search('airport{Enter}')
    expect(chipTexts()).toEqual(['“airport”'])
    expect(listed()).toEqual(['airport', 'hotel', 'gym'])
  })

  it('is left as it is in the URL that it is opened with', async () => {
    await open('/?text=airport')
    expect(chipTexts()).toEqual(['“airport”'])
  })
})

describe('the list of a search', () => {
  it('brings back the month and the wallet with Esc', async () => {
    useList.setState({ month: '2026-10' })
    stored.settings = { 'list-wallet': 'cash' }
    const { user, router } = await search('#home-ag gate{Enter}')
    await user.keyboard('{ArrowDown}{Escape}')
    expect(chips()).toEqual([])
    expect(shownIn(walletShown())).toBe('Cash')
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
      return Promise.resolve({ out: exchange()[2], into: exchange()[1] })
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
      return Promise.resolve({ out: exchange()[2], into: exchange()[1] })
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

  it('starts in the wallet shown, also from another page and in place of another search', async () => {
    stored.settings = { 'list-wallet': 'cash' }
    stored.rows = [...stored.rows, marked('e', '2025-01-01', { walletId: 'usd' })]
    const { user } = await open('/wallets')
    await user.keyboard(`${prefix}q`)
    await waitFor(() => expect(chipTexts()).toEqual(['$Cash', 'to finish']))
    expect(listed()).toEqual(['a', 'b', 'c', 'd'])
    await comeBack(user, '/taxi {Shift>}{Enter}{/Shift}')
    expect(chipTexts()).toEqual(['/Taxi'])
    await user.keyboard(`${prefix}q`)
    expect(chipTexts()).toEqual(['$Cash', 'to finish'])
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

describe('the row that prefix x deletes', () => {
  beforeEach(() => {
    stored.rows = ['a', 'b', 'c', 'd', 'e'].map((id, at) => marked(id, `2026-12-${18 - at}`))
    deleteForReal()
  })

  /** The line b has left, its details are open, and c has the keyboard. */
  async function finishLine(back = 'h') {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await user.keyboard('{ArrowDown}')
    await switchMark(user)
    await user.keyboard(back)
    expect(focused()).toBe('transaction-c')
    expect(details().getByText('about b')).toBeTruthy()
    return user
  }

  it.each([
    ['h', 'h'],
    ['prefix 1', `${prefix}1`],
  ])('is the one with the keyboard after a line left and %s', async (_name, back) => {
    const user = await finishLine(back)
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['c'])
    expect(focused()).toBe('transaction-d')
    expect(details().getByText('about d')).toBeTruthy()
  })

  it('is the same from the palette', async () => {
    const user = await finishLine()
    await user.keyboard('{Meta>}k{/Meta}Transaction: delete{Enter}')
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['c'])
    await waitFor(() => expect(focused()).toBe('transaction-d'))
  })

  it('is the row that x takes, and the selection goes first', async () => {
    const user = await finishLine()
    await user.keyboard('x')
    expect(selected()).toEqual(['c'])
    stored.deleteMany.mockResolvedValue({ transactions: [], transfers: [] })
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['c'])
  })

  it('is the one with the keyboard after any other edit took a row out of a month', async () => {
    const { user } = await open()
    await user.click(screen.getByRole('button', { name: /about b/ }))
    change('b', { date: '2026-10-01' })
    expect(focused()).toBe('transaction-c')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['c'])
  })

  it('is the one with the keyboard when nothing is chosen', async () => {
    const { user } = await open()
    await user.keyboard(`${prefix}1`)
    expect(focused()).toBe('transaction-a')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['a'])
    expect(focused()).toBe('transaction-b')
  })

  it('is the one that came back, which has the keyboard again and is what x takes', async () => {
    const user = await finishLine()
    change('b', { toFinish: 1 })
    expect(focused()).toBe('transaction-b')
    await user.keyboard('xx')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['b'])
  })

  it('is never one that left the list, wherever a click put the keyboard', async () => {
    const user = await finishLine()
    await user.click(screen.getByRole('region', { name: 'Total of the matches' }))
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
  })

  it.each([
    ['b', '{ArrowDown}', 'c'],
    ['e', '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}', 'd'],
  ])('is the open one in the details of %s, and the keyboard goes on', async (id, down, next) => {
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await user.keyboard(down)
    await switchMark(user)
    expect(listed()).not.toContain(id)
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith([id])
    expect(focused()).toBe(`transaction-${next}`)
    expect(details().getByText(`about ${next}`)).toBeTruthy()
  })

  it('leaves the keyboard in the list when the last line is finished and deleted', async () => {
    stored.rows = [marked('a', '2026-12-18')]
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await switchMark(user)
    await user.keyboard(`${prefix}x`)
    expect(hasFocus(list())).toBe(true)
  })

  it('goes on to the row of a receipt after a finished line', async () => {
    stored.rows = [
      marked('a', '2026-12-18'),
      marked('b', '2026-12-17'),
      { ...receiptLine('tea', 1, 'tea'), toFinish: 1 },
      marked('z', '2026-10-01'),
    ]
    const { user } = await open()
    await user.keyboard(`${prefix}q`)
    await user.keyboard('{ArrowDown}')
    await switchMark(user)
    await user.keyboard(`${prefix}x`)
    expect(hasFocus(receipt())).toBe(true)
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

  it.each([
    ['with other filters', '/?tag=["home-ag"]&text=["air"]', ['tag text']],
    ['alone', '/?tag=["home-ag"]', ['tag']],
  ])('waits for the lists before it asks for a name %s', async (_, path, searches) => {
    const { tags } = stored
    stored.tags = undefined as never
    useList.setState({ chosen: 'airport' })
    await open(path)
    expect(stored.asked).toEqual([])

    act(() => {
      stored.tags = tags
      changed.tell()
    })
    expect([...new Set(stored.asked)]).toEqual(searches)
    expect(listed()).toEqual(['airport'])
    // It is not in the month, which shows while the name is not read.
    expect(useList.getState().chosen).toBe('airport')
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

describe('what prefix x deletes after the list has changed', () => {
  beforeEach(deleteForReal)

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
    ['the wallet', (user) => pick(user, walletShown(), /Dollars/)],
    ['the "to finish" list', (user) => user.keyboard(`${prefix}q`)],
  ])('is not a transaction that the list does not have after %s', async (_name, go) => {
    const { user } = await openChosen()
    await go(user)
    expect(listed()).not.toContain('now')
    expect(shownDetails()).toBeNull()
    await user.keyboard(`${prefix}x`)
    await user.keyboard('{Meta>}k{/Meta}Transaction: delete{Enter}{Escape}{Escape}')
    expect(stored.deleteMany).not.toHaveBeenCalledWith(['now'])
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
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
    stored.late = false
    act(() => changed.tell())
    expect(useList.getState().chosen).toBeUndefined()
  })

  it('is the chosen one while the new list has it', async () => {
    const { user } = await openChosen()
    await comeBack(user, 'this{Enter}')
    expect(focused()).toBe('transaction-now')
    await user.keyboard(`${prefix}x`)
    expect(stored.deleteMany).toHaveBeenCalledExactlyOnceWith(['now'])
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
