import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { lastBackupQuery, takeBackupData } from '@/db/backup'
import { powerSync } from '@/db/database'
import { runMigrations, type WriteTx } from '@/db/migrations'
import { testDb } from '@/db/test-db'
import { saveWallet, walletsQuery } from '@/db/wallets'
import { setTabProfile } from '@/shared/profile/tab-profile'
import { showMessage, useUndoStore } from '@/shared/undo/undo-store'
import { backupText } from '../logic/backup-file'
import { useRestore } from '../stores/restore'
import { chooseBackup } from '../utils/choose-backup'
import { RestoreBackup } from './restore-backup'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})
const downloadFile = vi.hoisted(() => vi.fn<(name: string, text: string, type: string) => void>())
vi.mock('@/shared/download/download-file', () => ({ downloadFile }))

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

it('starts over when another tab has restored this profile, and not another one', async () => {
  const reload = vi.fn()
  vi.stubGlobal('location', { reload })
  const { channel } = otherTab()

  channel.postMessage('testing')
  // A message would have come by now.
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(reload).not.toHaveBeenCalled()

  channel.postMessage('real')
  await waitFor(() => expect(reload).toHaveBeenCalledOnce())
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
