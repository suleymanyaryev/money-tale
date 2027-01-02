import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppUpdate } from '@/shared/desktop/app-update'
import { setWriteAtExit } from '@/shared/profile/pending-writes'
import { useDesktopUpdate } from '../stores/desktop-update'
import { checkForDesktopUpdate, checkForDesktopUpdateAtStart } from '../utils/desktop-update'
import { DesktopUpdateMessage } from './desktop-update-message'
import { VersionRow } from './version-row'

const build = vi.hoisted(() => ({ isDesktopApp: true, isDevWindow: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
  get isDevWindow() {
    return build.isDevWindow
  },
}))
const findAppUpdate = vi.hoisted(() => vi.fn<() => Promise<AppUpdate | undefined>>())
vi.mock('@/shared/desktop/app-update', () => ({ findAppUpdate }))

/** The running download, for a test to move on or to end. */
let download: PromiseWithResolvers<void>
let showShare: (share: number | undefined) => void
const backUp = vi.fn<() => Promise<void>>()
const install = vi.fn<AppUpdate['install']>()
const newer: AppUpdate = { version: '0.5.0', install }

/** Lets what was started end, and the page follow. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)))
async function press(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
  await settle()
}
const buttons = () => screen.getAllByRole('button').map((button) => button.textContent)
const message = () => screen.queryByRole('status')?.textContent

beforeEach(() => {
  build.isDesktopApp = true
  build.isDevWindow = false
  sessionStorage.clear()
  useDesktopUpdate.setState({ status: 'unchecked' }, true)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  download = Promise.withResolvers<void>()
  backUp.mockReset().mockResolvedValue()
  setWriteAtExit(backUp)
  install.mockReset().mockImplementation(async (onProgress, beforeRestart) => {
    showShare = onProgress
    await download.promise
    await beforeRestart()
  })
  findAppUpdate.mockReset().mockResolvedValue(newer)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** The start of the app, with the message on the page. */
async function start() {
  render(<DesktopUpdateMessage />)
  checkForDesktopUpdateAtStart()
  await settle()
}

describe('the message of a newer desktop app', () => {
  it('says which version is ready, with Later and "Install and restart"', async () => {
    await start()

    expect(message()).toContain('Money Tale 0.5.0 is ready.')
    expect(buttons()).toEqual(['Later', 'Install and restart'])
  })

  it.each([
    ['there is no newer version', () => findAppUpdate.mockResolvedValue(undefined)],
    ['the check fails, as without a connection', () => findAppUpdate.mockRejectedValue('offline')],
  ])('shows nothing when %s', async (_, answer) => {
    answer()
    await start()

    expect(document.body.textContent).toBe('')
  })

  it.each([
    ['the web app', false, false],
    ['the dev window', true, true],
  ])('does not check in %s', async (_, isDesktopApp, isDevWindow) => {
    build.isDesktopApp = isDesktopApp
    build.isDevWindow = isDevWindow
    await start()

    expect(findAppUpdate).not.toHaveBeenCalled()
  })

  it('stays away after Later when the page loads again, until the app is started again', async () => {
    await start()
    await press('Later')
    expect(document.body.textContent).toBe('')

    // Opening a profile loads the page again, with the same session.
    useDesktopUpdate.setState({ status: 'unchecked' }, true)
    checkForDesktopUpdateAtStart()
    await settle()
    expect(document.body.textContent).toBe('')

    // A start of the app has a new session.
    sessionStorage.clear()
    checkForDesktopUpdateAtStart()
    await settle()
    expect(message()).toContain('Money Tale 0.5.0 is ready.')
  })

  it('comes back after Later for a version that is newer still', async () => {
    await start()
    await press('Later')
    findAppUpdate.mockResolvedValue({ version: '0.5.1', install })

    checkForDesktopUpdateAtStart()
    await settle()

    expect(message()).toContain('Money Tale 0.5.1 is ready.')
  })

  it('shows how far the download is, with no button, and writes the backup once it is there', async () => {
    await start()
    await press('Install and restart')

    expect(message()).toContain('Downloading 0.5.0… 0%')
    expect(screen.queryByRole('button')).toBeNull()
    act(() => showShare(0.4))
    expect(message()).toContain('Downloading 0.5.0… 40%')
    act(() => showShare(1))
    expect(message()).toContain('Installing 0.5.0…')
    expect(backUp).not.toHaveBeenCalled()

    download.resolve()
    await settle()
    expect(backUp).toHaveBeenCalledOnce()
  })

  it('says that the download failed, and tries again', async () => {
    await start()
    await press('Install and restart')
    download.reject(new Error('The connection was lost'))
    await settle()

    expect(message()).toContain('The update could not be downloaded.')
    expect(buttons()).toEqual(['Close', 'Try again'])
    expect(backUp).not.toHaveBeenCalled()

    download = Promise.withResolvers<void>()
    await press('Try again')
    expect(message()).toContain('Downloading 0.5.0… 0%')
    expect(install).toHaveBeenCalledTimes(2)
  })

  it('goes away on Close after a failed download', async () => {
    await start()
    await press('Install and restart')
    download.reject(new Error('The connection was lost'))
    await settle()

    await press('Close')

    expect(document.body.textContent).toBe('')
  })
})

const row = () => screen.getByText('Version').nextElementSibling?.textContent

describe('the version in Settings', () => {
  it.each([
    ['the web app', false, false],
    ['the dev window', true, true],
  ])('is only the version in %s', (_, isDesktopApp, isDevWindow) => {
    build.isDesktopApp = isDesktopApp
    build.isDevWindow = isDevWindow
    render(<VersionRow />)

    expect(row()).toBe(__APP_VERSION__)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says that the app is up to date after a check that found nothing', async () => {
    findAppUpdate.mockResolvedValue(undefined)
    render(<VersionRow />)
    expect(row()).toBe(__APP_VERSION__)

    await press('Check for updates')

    expect(row()).toBe(`${__APP_VERSION__}Up to date.`)
    expect(buttons()).toEqual(['Check for updates'])
  })

  it('says that a check failed, which the start keeps quiet, and checks again', async () => {
    findAppUpdate.mockRejectedValue(new Error('offline'))
    render(<VersionRow />)
    checkForDesktopUpdateAtStart()
    await settle()
    expect(row()).toBe(`${__APP_VERSION__}Could not check for updates.`)

    findAppUpdate.mockResolvedValue(undefined)
    await press('Check for updates')
    expect(row()).toBe(`${__APP_VERSION__}Up to date.`)
  })

  it('says so while it checks, and a second press starts no second check', async () => {
    const answer = Promise.withResolvers<undefined>()
    findAppUpdate.mockReturnValue(answer.promise)
    render(<VersionRow />)

    await press('Check for updates')
    await press('Check for updates')

    expect(row()).toBe(`${__APP_VERSION__}Checking for updates…`)
    expect(findAppUpdate).toHaveBeenCalledOnce()
  })

  it('offers the newer version, also after Later, and brings the message back', async () => {
    render(
      <>
        <VersionRow />
        <DesktopUpdateMessage />
      </>,
    )
    await act(() => checkForDesktopUpdate())
    await press('Later')
    expect(row()).toBe(`${__APP_VERSION__}Version 0.5.0 is ready.`)
    expect(buttons()).toEqual(['Install and restart'])

    await press('Install and restart')

    expect(row()).toBe(`${__APP_VERSION__}Downloading 0.5.0… 0%`)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('status')).toHaveLength(2)
  })

  it('says that the download failed, with "Try again"', async () => {
    render(<VersionRow />)
    await act(() => checkForDesktopUpdate())
    await press('Install and restart')
    download.reject(new Error('The connection was lost'))
    await settle()

    expect(row()).toBe(`${__APP_VERSION__}The update could not be downloaded.`)
    expect(buttons()).toEqual(['Try again'])
  })
})
