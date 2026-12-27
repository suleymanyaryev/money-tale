import { open, search, setUpPage, stored, tearDownPage } from './search-page-setup'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCommandStore } from '@/shared/commands/commands'
import { useUndoStore } from '@/shared/undo/undo-store'

const downloadFile = vi.hoisted(() => vi.fn())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
const saveTextFile = vi.hoisted(() => vi.fn<(name: string, text: string) => Promise<boolean>>())
vi.mock('@/shared/desktop/save-text-file', () => ({ saveTextFile }))

beforeEach(() => {
  setUpPage()
  downloadFile.mockReset()
  build.isDesktopApp = false
  saveTextFile.mockReset()
  useUndoStore.setState({ message: undefined })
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

  it('is downloaded by the command of the palette', async () => {
    const { user } = await search('airport{Enter}')
    await openPalette(user)
    await user.click(offered()!)
    await waitFor(() => expect(downloadFile).toHaveBeenCalledOnce())
  })

  it.each([
    ['Save', true],
    ['Cancel', false],
  ])(
    'goes through the save window of the desktop app, with no message after %s',
    async (_, saved) => {
      build.isDesktopApp = true
      saveTextFile.mockResolvedValue(saved)
      stored.readCsvRows.mockResolvedValue([])
      const { user } = await search('airport')
      await user.click(await screen.findByRole('button', { name: 'CSV' }))

      await waitFor(() => expect(saveTextFile).toHaveBeenCalledOnce())
      const [name, text] = saveTextFile.mock.calls[0]!
      expect(name).toMatch(/^money-tale-transactions-\d{4}-\d{2}-\d{2}\.csv$/)
      expect(text.codePointAt(0)).toBe(0xfe_ff)
      expect(downloadFile).not.toHaveBeenCalled()
      expect(useUndoStore.getState().message).toBeUndefined()
    },
  )

  it('says so when the file cannot be written', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    build.isDesktopApp = true
    saveTextFile.mockRejectedValue(new Error('No space left on device'))
    stored.readCsvRows.mockResolvedValue([])
    const { user } = await search('airport')
    await user.click(await screen.findByRole('button', { name: 'CSV' }))

    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Could not export.'))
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
