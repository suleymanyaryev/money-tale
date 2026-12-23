import { hasFocus, line, open, search, setUpPage, stored, tearDownPage } from './search-page-setup'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'

const downloadFile = vi.hoisted(() => vi.fn())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))

beforeEach(() => {
  setUpPage()
  downloadFile.mockReset()
  useCommandStore.setState({ paletteOpen: false })
})
afterEach(tearDownPage)

const csvButton = () => screen.queryByRole('button', { name: 'CSV' })

const offered = () => screen.queryByRole('option', { name: /Export the matches as CSV/ })

const openPalette = (user: Awaited<ReturnType<typeof open>>['user']) =>
  user.keyboard('{Control>}k{/Control}')

describe('the CSV file of the matches', () => {
  it('has neither the button nor the command while no search is on', async () => {
    const { user } = await open()
    expect(csvButton()).toBeNull()
    await openPalette(user)
    expect(screen.getByRole('option', { name: /Search transactions/ })).toBeTruthy()
    expect(offered()).toBeNull()
  })

  it('is downloaded by the button, of the filters with the text that is still typed', async () => {
    stored.readCsvRows.mockResolvedValue([
      {
        date: '2026-10-05',
        wallet: 'Cash',
        amount: -1000,
        currency: 'TMT',
        note: 'Airport',
        people: '[]',
        tags: '["home-ag"]',
        rate: 1,
        toFinish: 0,
        quantity: null,
        size: null,
        originalAmount: null,
      },
    ])
    const { user } = await search('#home-ag airport')
    await user.click(await screen.findByRole('button', { name: 'CSV' }))
    await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
    expect(stored.readCsvRows).toHaveBeenCalledWith([
      { field: 'tag', value: 'home-ag' },
      { field: 'text', value: 'airport' },
    ])
    const [name, text, type] = downloadFile.mock.calls[0] as [string, string, string]
    expect(name).toMatch(/^money-tale-transactions-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(text.split('\r\n', 2)[1]).toMatch(/^2026-10-05,Cash,-10\.00,TMT,.*,home-ag,,,Airport,/)
    expect(type).toBe('text/csv;charset=utf-8')
  })

  // The hint under the line goes when the line is left, which would move the button away mid-click.
  it('leaves the cursor in the search line when the button is clicked', async () => {
    const { user } = await search('airport')
    await user.click(await screen.findByRole('button', { name: 'CSV' }))
    expect(hasFocus(line())).toBe(true)
  })

  it('has Add beside it, which keeps the cursor in the search line until its click', async () => {
    await search('airport')
    const add = await screen.findByRole('button', { name: 'Add' })

    // False is the press not moving the keyboard.
    expect(fireEvent.mouseDown(add)).toBe(false)

    add.focus()
    expect(fireEvent.mouseDown(add)).toBe(true)
  })

  it('is downloaded by the command of the palette', async () => {
    const { user } = await search('airport{Enter}')
    await openPalette(user)
    await user.click(offered()!)
    await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
  })

  it('is not offered on another page, where the search has gone', async () => {
    const { user, router } = await search('airport{Enter}')
    await openPalette(user)
    expect(offered()).toBeTruthy()
    await user.keyboard('{Escape}')
    await router.navigate({ to: '/wallets' })
    await openPalette(user)
    expect(offered()).toBeNull()
  })
})
