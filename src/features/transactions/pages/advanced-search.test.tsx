import {
  type User,
  comeBack,
  field,
  focused,
  form,
  hasFocus,
  line,
  list,
  listed,
  offered,
  open,
  openForm,
  prefix,
  search,
  setUpPage,
  shownDetails,
  stored,
  tearDownPage,
} from './search-page-setup'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

beforeEach(setUpPage)
afterEach(tearDownPage)

const formChips = () =>
  within(form()!)
    .queryAllByRole('button', { name: /^Remove / })
    .map(({ textContent }) => textContent)

const lineChips = () =>
  within(list())
    .queryAllByRole('button', { name: /^Remove / })
    .map(({ textContent }) => textContent)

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
    await user.keyboard('{Escape}')
    expect(form()).toBeNull()
  })

  it('tell categories of one name apart, as the line does, and take them all', async () => {
    const other = { name: 'Other', kind: 'expense', icon: 'car', color: 'blue', archived: 0 }
    stored.moreCategories = [
      { ...other, id: 'other', parent_id: null },
      { ...other, id: 'other-food', parent_id: 'food' },
    ]
    const { user } = await search('/taxi /other ')
    expect(lineChips()).toEqual(['/Taxi', '/Other (expense)', '/Other (Food, expense)'])
    await user.keyboard(`${prefix}\\`)
    expect(formChips()).toEqual(['Taxi', 'Other (expense)', 'Other (Food, expense)'])
    await user.click(screen.getAllByRole('button', { name: 'Remove Other (expense)' })[0]!)
    expect(formChips()).toEqual(['Taxi', 'Other (Food, expense)'])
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

  it.each([
    ['Amount', '100', '50', '20', '>', '<', 'Type the smaller amount first.'],
    ['Date', '2026-11', '2026-10', '2026-09', 'from:', 'to:', 'Type the earlier date first.'],
  ])(
    'refuse %s limits the wrong way round, once left or entered, until one is changed',
    async (name, high, low, lower, from, to, reason) => {
      const { user } = await openForm(`${name} from`)
      await user.keyboard(high)
      await user.tab()
      await user.keyboard(low)
      expect(lineChips()).toEqual([`${from}${high}`])
      expect(screen.queryByText(reason)).toBeNull()
      await user.keyboard('{Enter}')
      expect(screen.getByText(reason)).toBeTruthy()
      expect(hasFocus(field(`${name} to`))).toBe(true)
      expect(field(`${name} to`).getAttribute('aria-invalid')).toBe('true')
      expect(field(`${name} from`).getAttribute('aria-invalid')).toBeNull()

      await user.clear(field(`${name} from`))
      await user.type(field(`${name} from`), lower)
      expect(screen.queryByText(reason)).toBeNull()
      expect(new Set(lineChips())).toEqual(new Set([`${from}${lower}`, `${to}${low}`]))
      expect(field(`${name} to`).value).toBe(low)

      await user.clear(field(`${name} from`))
      await user.type(field(`${name} from`), high)
      await user.tab()
      expect(screen.getByText(reason)).toBeTruthy()
      expect(field(`${name} from`).getAttribute('aria-invalid')).toBe('true')
    },
  )

  it('leave two limits of the line as they are, also the wrong way round', async () => {
    const { user } = await search('>100 <50 ')
    await user.keyboard(`${prefix}\\`)
    act(() => field('Amount from').focus())
    await user.keyboard('{Tab}{Tab}')
    expect(lineChips()).toEqual(['>100', '<50'])
    expect(screen.queryByText('Type the smaller amount first.')).toBeNull()
  })

  it('do not keep a refused limit once the other one is removed in the line', async () => {
    const { user } = await openForm('Amount from')
    await user.keyboard('100{Tab}50{Tab}')
    await user.click(screen.getByRole('button', { name: 'Remove >100' }))
    expect(field('Amount from').value).toBe('')
    expect(field('Amount to').value).toBe('')
    expect(screen.queryByText('Type the smaller amount first.')).toBeNull()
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

describe('a search from the form with one wallet shown', () => {
  beforeEach(() => {
    stored.settings = { 'list-wallet': 'cash' }
  })

  it.each([
    ['Text', 'airport', '“airport”'],
    ['Category', 'taxi{Enter}', '/Taxi'],
    ['Amount from', '5', '>5'],
    ['Wallet', 'old{Enter}', '$Old card'],
  ])('starts in that wallet from the field %s', async (name, typed, chip) => {
    const { user } = await openForm(name)
    await user.keyboard(typed)
    expect(lineChips()).toEqual(['$Cash', chip])
    expect(formChips()).toContain('Cash')
  })

  it('starts there from the mark, and does not get the chip back once it is removed', async () => {
    const { user } = await openForm()
    await user.click(within(form()!).getByRole('checkbox'))
    expect(lineChips()).toEqual(['$Cash', 'to finish'])
    await user.click(within(form()!).getByRole('button', { name: 'Remove Cash' }))
    await user.type(field('Text'), 'airport')
    expect(lineChips()).toEqual(['to finish', '“airport”'])
  })

  it.each([
    ['Date from', '2026-10', '{Backspace}', '1', 'from:2026-11'],
    ['Amount from', '5', '{Backspace}', '7', '>7'],
    ['Text', 'a', '{ArrowLeft}{Backspace}', 'b', '“b”'],
  ])(
    'does not get the removed chip back while the only filter, %s, is retyped',
    async (name, typed, erased, retyped, chip) => {
      const { user } = await openForm(name)
      await user.keyboard(typed)
      await user.click(within(form()!).getByRole('button', { name: 'Remove Cash' }))
      await user.click(field(name))
      await user.keyboard(erased)
      expect(lineChips()).toEqual([])
      await user.keyboard(retyped)
      expect(lineChips()).toEqual([chip])
    },
  )

  it.each([
    ['"Clear all"', (user: User) => user.click(screen.getByRole('button', { name: 'Clear all' }))],
    [
      'leaving it with no filters',
      async (user: User) => {
        await user.keyboard('{ArrowLeft}{Backspace}{Escape}')
        await user.keyboard(`${prefix}\\`)
      },
    ],
  ])('gets the removed chip again after %s', async (_name, end) => {
    const { user } = await openForm()
    await user.keyboard('airport')
    await user.click(within(form()!).getByRole('button', { name: 'Remove Cash' }))
    await user.click(field('Text'))
    await end(user)
    expect(lineChips()).toEqual([])
    await user.type(field('Text'), 'station')
    expect(lineChips()).toEqual(['$Cash', '“station”'])
  })

  it('starts there again after "Clear all", and not with what is no filter', async () => {
    const { user } = await openForm()
    await user.keyboard('airport')
    await user.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(lineChips()).toEqual([])
    await user.type(field('Date from'), '2026-1')
    expect(lineChips()).toEqual([])
    await user.keyboard('0')
    expect(lineChips()).toEqual(['$Cash', 'from:2026-10'])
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

  it('does not come from "Clear all" with prefix z either, also over a selection', async () => {
    const { user } = await search('/taxi airp')
    await user.keyboard(`${prefix}a`)
    await user.keyboard(`${prefix}\\`)
    act(() => field('Date from').focus())
    await user.keyboard(`2026-1x${prefix}z`)
    expect(lineChips()).toEqual([])
    expect(field('Date from').value).toBe('')
    expect(form()).toBeTruthy()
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
    await user.keyboard(`${prefix}\\${prefix}x`)
    expect(stored.deleteMany).not.toHaveBeenCalled()
    expect(form()).toBeTruthy()
  })
})
