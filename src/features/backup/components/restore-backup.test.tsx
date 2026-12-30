import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { lastBackupQuery, takeBackupData } from '@/db/backup'
import { powerSync } from '@/db/database'
import { runMigrations, type WriteTx } from '@/db/migrations'
import { testDb } from '@/db/test-db'
import { saveWallet, walletsQuery } from '@/db/wallets'
import { keyFromPassword } from '@/shared/password/password-key'
import {
  openProtectedBackup,
  protectBackup,
  readProtectedBackup,
} from '@/shared/password/protected-backup'
import { clearTabProfile, setTabProfile } from '@/shared/profile/tab-profile'
import { setDropUnsavedWork } from '@/shared/profile/unsaved-work'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { backupText } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { cancelRestore } from '../utils/answer-restore'
import { chooseBackup } from '../utils/choose-backup'
import { RestoreBackup } from './restore-backup'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
const downloadFile = vi.hoisted(() => vi.fn<(name: string, text: string, type: string) => void>())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
const saveTextFile = vi.hoisted(() => vi.fn<(name: string, text: string) => Promise<boolean>>())
vi.mock('@/shared/desktop/save-text-file', () => ({ saveTextFile }))
const writeToDownloads = vi.hoisted(() => vi.fn<(name: string, text: string) => Promise<string>>())
vi.mock('@/shared/desktop/write-to-downloads', () => ({ writeToDownloads }))

const evening = new Date(2026, 11, 20, 18, 4)
const weekAgo = '2026-12-13T08:00:00.000Z'
const onRestored = vi.fn()
/** The file fields that were asked to open the file picker. */
let pickers: HTMLInputElement[] = []
let tx: WriteTx

async function read(query: { compile(): { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll<Record<string, unknown>>(sql, [...parameters])
}

const walletNames = async () => {
  const wallets = await read(walletsQuery)
  return wallets.map(({ name }) => name)
}

async function newDatabase() {
  tx = testDb()
  await runMigrations(tx)
}

/** A file of a database with one wallet. */
let file: string

beforeEach(async () => {
  vi.setSystemTime(evening)
  setTabProfile({ id: 'real', file: 'real.db' })
  await newDatabase()
  await saveWallet({ name: 'From the file', currency: 'TMT', openingBalance: 500 })
  file = backupText(await takeBackupData(), { appVersion: '0.1.0', createdAt: weekAgo })
  await newDatabase()

  pickers = []
  vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(function (
    this: HTMLInputElement,
  ) {
    pickers.push(this)
  })
  onRestored.mockReset()
  downloadFile.mockReset()
  build.isDesktopApp = false
  saveTextFile.mockReset()
  writeToDownloads.mockReset()
  writeToDownloads.mockImplementation((name) => Promise.resolve(name))
  useUndoStore.setState({ message: undefined })
  useRestore.setState({ waiting: undefined, restoring: false })
  render(<RestoreBackup onRestored={onRestored} />)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function choose(text: string) {
  chooseBackup()
  const picker = pickers.at(-1)!
  expect([picker.type, picker.accept]).toEqual(['file', '.json,application/json'])
  Object.defineProperty(picker, 'files', { value: [new File([text], 'backup.json')] })
  picker.dispatchEvent(new Event('change'))
}

const button = (name: string) => screen.findByRole('button', { name })
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
const press = async (name: string) => userEvent.click(await button(name))

// WebKit forgets a field that only a script held, and then never says which file was chosen.
it.each(['change', 'cancel'])(
  'keeps the file field in the page while the file window is open, until %s',
  (answer) => {
    chooseBackup()
    const picker = pickers.at(-1)!
    expect(picker.isConnected).toBe(true)

    Object.defineProperty(picker, 'files', { value: [new File([file], 'backup.json')] })
    picker.dispatchEvent(new Event(answer))
    expect(picker.isConnected).toBe(false)
  },
)

it('shows what is in the chosen file, and changes nothing until Restore', async () => {
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)

  const dialog = await screen.findByRole('dialog')
  expect(dialog.textContent).toContain('From the file5.00 TMT')
  expect(dialog.textContent).toContain('A safety copy')

  await press('Cancel')
  await closed()
  expect(await walletNames()).toEqual(['Here'])
  expect(downloadFile).not.toHaveBeenCalled()
  expect(onRestored).not.toHaveBeenCalled()
})

it('downloads the data as it is now as a safety copy, then replaces it with the file', async () => {
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  showMessage('Wallet deleted', () => Promise.resolve())
  choose(file)
  await press('Restore')
  await closed()

  const [name, copy] = downloadFile.mock.calls[0]!
  expect(name).toBe('money-tale-2026-12-20-before-restore.json')
  expect(JSON.parse(copy)).toMatchObject({
    createdAt: evening.toISOString(),
    tables: { wallets: [{ name: 'Here' }] },
  })
  expect(await walletNames()).toEqual(['From the file'])
  // The safety copy keeps a time of its own, which must not outlast the restore.
  expect(await read(lastBackupQuery)).toEqual([{ value: weekAgo }])
  // It says what was done, in place of the Undo, whose deleted wallet is gone for good.
  expect(useUndoStore.getState().message).toEqual({ text: 'Backup restored.' })
  expect(onRestored).toHaveBeenCalledOnce()
})

/** What another tab of the app would hear. */
function otherTab() {
  const channel = new BroadcastChannel('money-tale-restore')
  const heard = vi.fn()
  channel.addEventListener('message', heard)
  return { channel, heard }
}

it('tells the other tabs whose data it has replaced, once it has, and not before', async () => {
  const { channel, heard } = otherTab()
  choose(file)
  await screen.findByRole('dialog')
  expect(heard).not.toHaveBeenCalled()

  await press('Restore')
  await closed()

  await waitFor(() => expect(heard).toHaveBeenCalledOnce())
  expect(heard.mock.calls[0]![0]).toMatchObject({ data: 'real' })
  channel.close()
})

it('still tells the other tabs when the profile is exited while it restores', async () => {
  const { channel, heard } = otherTab()
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  // Exit clears what the tab holds at once, while a restore under way goes on.
  downloadFile.mockImplementation(() => clearTabProfile())
  choose(file)
  await press('Restore')
  await closed()

  expect(useUndoStore.getState().message?.text).toBe('Backup restored.')
  await waitFor(() => expect(heard).toHaveBeenCalledOnce())
  expect(heard.mock.calls[0]![0]).toMatchObject({ data: 'real' })
  channel.close()
})

it('starts over when another tab has restored this profile, and not another one', async () => {
  const reload = vi.fn()
  vi.stubGlobal('location', { reload })
  const drop = vi.fn<() => void>(() => expect(reload).not.toHaveBeenCalled())
  const forget = setDropUnsavedWork(drop)
  const { channel } = otherTab()

  channel.postMessage('testing')
  // A message would have come by now.
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(reload).not.toHaveBeenCalled()
  expect(drop).not.toHaveBeenCalled()

  channel.postMessage('real')
  await waitFor(() => expect(reload).toHaveBeenCalledOnce())
  expect(drop).toHaveBeenCalledOnce()
  forget()
  channel.close()
})

it('makes no safety copy of an empty app, and promises none', async () => {
  choose(file)
  const dialog = await screen.findByRole('dialog')
  expect(dialog.textContent).not.toContain('safety copy')

  await press('Restore')
  await closed()
  expect(downloadFile).not.toHaveBeenCalled()
  expect(await walletNames()).toEqual(['From the file'])
})

it('replaces nothing when the safety copy fails', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { channel, heard } = otherTab()
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  downloadFile.mockImplementation(() => {
    throw new Error('blocked')
  })
  choose(file)
  await press('Restore')
  await closed()

  expect(await walletNames()).toEqual(['Here'])
  expect(useUndoStore.getState().message?.text).toBe('Could not restore. Nothing was changed.')
  expect(onRestored).not.toHaveBeenCalled()
  // A message would have come by now.
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(heard).not.toHaveBeenCalled()
  channel.close()
})

it('writes the safety copy into Downloads in the desktop app, and says where it is', async () => {
  build.isDesktopApp = true
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  const dialog = await screen.findByRole('dialog')
  expect(dialog.textContent).toContain(
    'A safety copy of the data you have now is saved in Downloads first.',
  )
  await press('Restore')
  await closed()

  expect(writeToDownloads).toHaveBeenCalledOnce()
  const [name, copy] = writeToDownloads.mock.calls[0]!
  expect(name).toBe('money-tale-2026-12-20-before-restore.json')
  expect(JSON.parse(copy)).toMatchObject({ tables: { wallets: [{ name: 'Here' }] } })
  expect(saveTextFile).not.toHaveBeenCalled()
  expect(downloadFile).not.toHaveBeenCalled()
  expect(await walletNames()).toEqual(['From the file'])
  expect(useUndoStore.getState().message).toEqual({
    text: 'Backup restored. The data from before is in Downloads.',
  })
})

it('names no file in the desktop app when it was empty', async () => {
  build.isDesktopApp = true
  choose(file)
  await press('Restore')
  await closed()

  expect(writeToDownloads).not.toHaveBeenCalled()
  expect(await walletNames()).toEqual(['From the file'])
  expect(useUndoStore.getState().message).toEqual({ text: 'Backup restored.' })
})

it('replaces nothing in the desktop app when the safety copy cannot be written', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  build.isDesktopApp = true
  writeToDownloads.mockRejectedValue(new Error('No space left on device'))
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  await press('Restore')
  await closed()

  expect(await walletNames()).toEqual(['Here'])
  expect(useUndoStore.getState().message?.text).toBe('Could not restore. Nothing was changed.')
  expect(onRestored).not.toHaveBeenCalled()
})

it('restores once, however often it is asked while it works', async () => {
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  const restore = await button('Restore')
  // Another write keeps the database busy, so the restore is still working.
  let release: (() => void) | undefined
  const busy = powerSync.writeTransaction(() => new Promise<void>((resolve) => (release = resolve)))

  restore.click()
  restore.click()
  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('dialog')).toBeTruthy()

  release!()
  await busy
  await closed()
  expect(downloadFile).toHaveBeenCalledOnce()
  expect(onRestored).toHaveBeenCalledOnce()
})

it('shows that it restores, takes no press meanwhile, and keeps the keyboard in the dialog', async () => {
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  const restore = await button('Restore')
  // Another write keeps the database busy, so the restore is still working.
  let release: (() => void) | undefined
  const busy = powerSync.writeTransaction(() => new Promise<void>((resolve) => (release = resolve)))

  await userEvent.click(restore)

  const dialog = screen.getByRole('dialog')
  const cancel = await button('Cancel')
  const focused = (element: HTMLElement) =>
    waitFor(() => expect(element.matches(':focus')).toBe(true))
  expect(restore.textContent).toBe('Restoring…')
  expect(restore.getAttribute('aria-disabled')).toBe('true')
  expect(cancel.getAttribute('aria-disabled')).toBe('true')
  await focused(restore)
  // Tab goes round the dialog, and not to the page behind.
  await userEvent.tab()
  await focused(cancel)
  await userEvent.tab()
  await focused(restore)
  await userEvent.click(cancel)
  await userEvent.click(restore)
  await userEvent.click(document.body)
  expect(screen.getByRole('dialog')).toBe(dialog)

  release!()
  await busy
  await closed()
  expect(downloadFile).toHaveBeenCalledOnce()
  expect(onRestored).toHaveBeenCalledOnce()
  expect(useUndoStore.getState().message?.text).toBe('Backup restored.')
})

it('refuses a file that is no backup, with nothing to restore', async () => {
  choose('date,amount')

  const dialog = await screen.findByRole('dialog')
  expect(dialog.textContent).toContain('This is not a Money Tale backup.')
  expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  await press('Close')
  await closed()
})

it('takes the same file again, after it was cancelled', async () => {
  choose(file)
  await press('Cancel')
  await closed()

  choose(file)
  expect(await screen.findByRole('dialog')).toBeTruthy()
})

const lock = { salt: '000102030405060708090a0b0c0d0e0f' }
const key = await keyFromPassword('sesame', lock.salt)
const protect = (text: string) => protectBackup(text, { ...lock, key })

const passwordField = () => screen.findByLabelText<HTMLInputElement>('Password of this backup')

async function answer(password: string) {
  await passwordField()
  await userEvent.keyboard(password + '{Enter}')
}

it('asks the password of a protected backup, with no summary before it', async () => {
  choose(await protect(file))

  const field = await passwordField()
  await waitFor(() => expect(field.matches(':focus')).toBe(true))
  expect(field.type).toBe('password')
  expect(screen.getByRole('dialog').textContent).not.toContain('From the file')
  expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()

  await press('Cancel')
  await closed()
})

it('says "Wrong password", stays open and changes nothing', async () => {
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(await protect(file))
  await answer('open')

  expect(await screen.findByText('Wrong password')).toBeTruthy()
  const field = await passwordField()
  expect(field.matches(':focus')).toBe(true)
  // Selected, so that typing goes over it.
  expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4])
  expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  expect(await walletNames()).toEqual(['Here'])
  expect(downloadFile).not.toHaveBeenCalled()

  await userEvent.keyboard('sesam')
  expect(screen.queryByText('Wrong password')).toBeNull()
  await userEvent.keyboard('e{Enter}')
  expect(await screen.findByRole('button', { name: 'Restore' })).toBeTruthy()
})

it('goes on with the right password as with a readable file, and keeps Enter off Restore', async () => {
  choose(await protect(file))
  await answer('sesame')

  const dialog = await screen.findByRole('dialog', { name: 'Restore this backup?' })
  expect(dialog.textContent).toContain('From the file5.00 TMT')
  const cancel = await button('Cancel')
  await waitFor(() => expect(cancel.matches(':focus')).toBe(true))

  await press('Restore')
  await closed()
  expect(await walletNames()).toEqual(['From the file'])
  expect(onRestored).toHaveBeenCalledOnce()
})

it('refuses what was decrypted as it refuses a readable file', async () => {
  const newer = JSON.stringify({ ...(JSON.parse(file) as object), databaseVersion: 999 })
  choose(await protect(newer))
  await answer('sesame')

  expect(await screen.findByText(/from a newer version of Money Tale/)).toBeTruthy()
  const close = await button('Close')
  await waitFor(() => expect(close.matches(':focus')).toBe(true))
  expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
})

it('refuses a protected file of a later version without asking for its password', async () => {
  const later = { ...(JSON.parse(await protect(file)) as object), version: 2 }
  choose(JSON.stringify(later))

  expect(await screen.findByText(/from a newer version of Money Tale/)).toBeTruthy()
  expect(screen.queryByLabelText('Password of this backup')).toBeNull()
})

it('asks in the profile the file came from too, and protects the safety copy there', async () => {
  setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt: lock.salt } })
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(await protect(file))
  await answer('sesame')
  await press('Restore')
  await closed()

  const [name, copy] = downloadFile.mock.calls[0]!
  expect(name).toBe('money-tale-2026-12-20-before-restore.json')
  expect(copy).not.toContain('"Here"')
  const protectedCopy = readProtectedBackup(copy) as Parameters<typeof openProtectedBackup>[0]
  const opened = await openProtectedBackup(protectedCopy, 'sesame')
  expect(JSON.parse(opened!)).toMatchObject({ tables: { wallets: [{ name: 'Here' }] } })
  expect(await walletNames()).toEqual(['From the file'])
})

it('does not come back when it is cancelled while the password is being tried', async () => {
  choose(await protect(file))
  await answer('sesame')
  cancelRestore()
  await closed()

  // Longer than the key takes to make.
  await new Promise((resolve) => setTimeout(resolve, 500))
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('protects the safety copy in Downloads for a profile with a password', async () => {
  build.isDesktopApp = true
  setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt: lock.salt } })
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  await press('Restore')
  await closed()

  const [, copy] = writeToDownloads.mock.calls[0]!
  expect(copy).not.toContain('"Here"')
  const protectedCopy = readProtectedBackup(copy) as Parameters<typeof openProtectedBackup>[0]
  const opened = await openProtectedBackup(protectedCopy, 'sesame')
  expect(JSON.parse(opened!)).toMatchObject({ tables: { wallets: [{ name: 'Here' }] } })
  expect(await walletNames()).toEqual(['From the file'])
})

it('writes and replaces nothing in the desktop app once the tab no longer knows its profile', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  build.isDesktopApp = true
  await saveWallet({ name: 'Here', currency: 'TMT', openingBalance: 0 })
  choose(file)
  await button('Restore')
  clearTabProfile()
  await press('Restore')
  await closed()

  expect(writeToDownloads).not.toHaveBeenCalled()
  expect(await walletNames()).toEqual(['Here'])
  expect(useUndoStore.getState().message?.text).toBe('Could not restore. Nothing was changed.')
})
