import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setTabProfile } from '@/shared/profile/tab-profile'
import { useUndoStore } from '@/shared/undo/undo-store'
import { FirstStartGate } from './first-start-gate'

// The live query and the data settings table need the real database, which cannot start under test.
const stored = vi.hoisted(() => ({ rows: undefined as { value: string }[] | undefined }))
const setMainCurrency = vi.hoisted(() => vi.fn<(code: string) => Promise<void>>())

vi.mock('@/db/use-live-query', () => ({ useLiveQuery: () => stored.rows }))
vi.mock('@/db/data-settings', () => ({ setMainCurrency, mainCurrencyQuery: {} }))
const restoreBackup = vi.hoisted(() => vi.fn<(backup: unknown) => Promise<void>>())
vi.mock('@/db/backup', () => ({
  backupColumns: { wallets: {}, transactions: {}, rates: {}, data_settings: { value: 'TEXT' } },
  latestVersion: 1,
  holdsNoData: () => Promise.resolve(true),
  restoreBackup,
}))
const downloadFile = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
const exitProfile = vi.hoisted(() => vi.fn<() => void>())
vi.mock('@/features/profiles/utils/exit-profile', () => ({ exitProfile, tellTabsToExit: () => {} }))

beforeEach(() => {
  // The first start question is inside an open profile, which a restore reads.
  setTabProfile({ id: 'real', file: 'real.db' })
  stored.rows = []
  setMainCurrency.mockReset().mockResolvedValue()
  exitProfile.mockReset()
  restoreBackup.mockReset().mockImplementation(() => {
    stored.rows = [{ value: 'USD' }]
    return Promise.resolve()
  })
  downloadFile.mockReset()
  useUndoStore.setState({ message: undefined })
  started.mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const started = vi.fn()
const renderGate = () =>
  render(
    <FirstStartGate onStarted={started}>
      <p>The app</p>
    </FirstStartGate>,
  )

describe('FirstStartGate', () => {
  it('shows nothing until the database has answered, so a normal start does not flash', () => {
    stored.rows = undefined
    const { container } = renderGate()
    expect(container.textContent).toBe('')
  })

  it('shows the app when a main currency is chosen', () => {
    stored.rows = [{ value: 'USD' }]
    renderGate()
    expect(screen.getByText('The app')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Choose your main currency' })).toBeNull()
  })

  it('asks for the main currency instead of the app when none is chosen', () => {
    renderGate()
    expect(screen.getByRole('heading', { name: 'Choose your main currency' })).toBeTruthy()
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('treats a saved value that is not a known currency as no choice', () => {
    stored.rows = [{ value: 'XYZ' }]
    renderGate()
    expect(screen.getByRole('heading', { name: 'Choose your main currency' })).toBeTruthy()
  })

  it('lists the seven currencies with their names, TMT chosen and focused', () => {
    renderGate()
    expect(screen.getAllByRole('radio')).toHaveLength(7)
    expect(screen.getByText('Turkmen manat')).toBeTruthy()
    const tmt = screen.getByRole('radio', { name: /^TMT/ })
    expect((tmt as HTMLInputElement).checked).toBe(true)
    expect(tmt.matches(':focus')).toBe(true)
  })

  it('says the main currency is locked after the first transaction', () => {
    renderGate()
    expect(screen.getByText(/locked after your first transaction/)).toBeTruthy()
  })

  it('leaves the profile without an answer', () => {
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Exit profile' }))
    expect(exitProfile).toHaveBeenCalledOnce()
    expect(setMainCurrency).not.toHaveBeenCalled()
  })

  it('leaves the profile with the prefix and Shift+Q, also after Cmd+K', async () => {
    const user = userEvent.setup()
    renderGate()

    await user.keyboard('{Control>}k{/Control}{Control>}b{/Control}')
    expect(screen.getByRole('button', { name: 'Exit profile' }).textContent).toContain('Shift+Q')
    await user.keyboard('{Shift>}Q{/Shift}')

    expect(exitProfile).toHaveBeenCalledOnce()
    expect(setMainCurrency).not.toHaveBeenCalled()
  })

  it('saves TMT when nothing else is chosen', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledWith('TMT'))
  })

  it('saves the currency that was chosen, and names it on the button', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('radio', { name: /^EUR/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue with EUR' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledWith('EUR'))
  })

  it('tells the app the question was answered, once the choice is saved', async () => {
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await waitFor(() => expect(started).toHaveBeenCalledTimes(1))
    expect(setMainCurrency).toHaveBeenCalledTimes(1)
  })

  it('does not say so when saving fails', async () => {
    setMainCurrency.mockRejectedValueOnce(new Error('disk full'))
    renderGate()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with TMT' }))
    await screen.findByRole('alert')
    expect(started).not.toHaveBeenCalled()
  })

  it('has the button disabled while saving', async () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    setMainCurrency.mockReturnValueOnce(promise)
    renderGate()
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Continue with TMT' })
    fireEvent.click(button)
    expect(button.disabled).toBe(true)
    resolve()
    await waitFor(() => expect(button.disabled).toBe(false))
  })

  it('says saving failed, keeps the choice, and lets the user try again', async () => {
    setMainCurrency.mockRejectedValueOnce(new Error('disk full'))
    renderGate()
    fireEvent.click(screen.getByRole('radio', { name: /^GBP/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue with GBP' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Your choice could not be saved. Try again.')

    fireEvent.click(screen.getByRole('button', { name: 'Continue with GBP' }))
    await waitFor(() => expect(setMainCurrency).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })
})

/** Takes "Restore a backup" by keyboard and picks a file with this text. */
async function chooseFile(user: ReturnType<typeof userEvent.setup>, text: string) {
  const pickers: HTMLInputElement[] = []
  vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
    this: HTMLInputElement,
  ) {
    pickers.push(this)
  })
  // From the currencies over Continue.
  await user.tab()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Restore a backup' }).matches(':focus')).toBe(true)
  await user.keyboard('{Enter}')
  const picker = pickers[0]!
  Object.defineProperty(picker, 'files', { value: [new File([text], 'backup.json')] })
  picker.dispatchEvent(new Event('change'))
  await screen.findByRole('dialog')
}

const backupOfDollars = JSON.stringify({
  format: 'money-tale-backup',
  databaseVersion: 1,
  appVersion: '0.1.0',
  createdAt: '2026-12-13T08:00:00.000Z',
  tables: { data_settings: [{ id: 'main_currency', value: 'USD' }] },
})

describe('a backup at the first start', () => {
  it('opens the app with its data and main currency, and saves no safety copy', async () => {
    const user = userEvent.setup()
    const { rerender } = renderGate()
    await chooseFile(user, backupOfDollars)
    expect(screen.getByRole('dialog').textContent).not.toContain('safety copy')

    await user.tab()
    await user.keyboard('{Enter}')

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(restoreBackup).toHaveBeenCalledOnce()
    await waitFor(() => expect(useUndoStore.getState().message?.text).toBe('Backup restored.'))
    expect(downloadFile).not.toHaveBeenCalled()
    expect(setMainCurrency).not.toHaveBeenCalled()
    // As the live query does once the restore is written.
    rerender(
      <FirstStartGate onStarted={started}>
        <p>The app</p>
      </FirstStartGate>,
    )
    expect(screen.getByText('The app')).toBeTruthy()
    expect(started).not.toHaveBeenCalled()
  })

  it('refuses a file that is no backup, and still asks for the currency', async () => {
    const user = userEvent.setup()
    renderGate()

    await chooseFile(user, 'a shopping list')

    expect(screen.getByRole('dialog').textContent).toContain('This is not a Money Tale backup.')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(restoreBackup).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Choose your main currency' })).toBeTruthy()
  })

  it('says so when the restore fails', async () => {
    restoreBackup.mockRejectedValue(new Error('disk full'))
    const user = userEvent.setup()
    renderGate()
    await chooseFile(user, backupOfDollars)

    await user.click(screen.getByRole('button', { name: 'Restore' }))

    expect(await screen.findByText('Could not restore. Nothing was changed.')).toBeTruthy()
  })
})
