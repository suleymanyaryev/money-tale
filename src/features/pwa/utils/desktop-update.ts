import { findAppUpdate, type AppUpdate } from '@/shared/desktop/app-update'
import { isDesktopApp, isDevWindow } from '@/shared/desktop/is-desktop-app'
import { writeAtExit } from '@/shared/profile/pending-writes'
import { useDesktopUpdate } from '../stores/desktop-update'

/** The dev window is no installed app, so there is nothing to replace. */
export const updatesItself = () => isDesktopApp && !isDevWindow

// The version that "Later" was pressed on. It lasts until the app is quit: opening a profile loads
// the page again, and must not bring the message back.
const laterKey = 'update-later'

let found: AppUpdate | undefined

export async function checkForDesktopUpdate() {
  useDesktopUpdate.setState({ status: 'checking' }, true)
  try {
    found = await findAppUpdate()
  } catch (error) {
    // Also without a connection, and for a release whose desktop build failed.
    console.error('Could not check for updates', error)
    useDesktopUpdate.setState({ status: 'check-failed' }, true)
    return
  }
  useDesktopUpdate.setState(
    found
      ? {
          status: 'found',
          version: found.version,
          hidden: sessionStorage.getItem(laterKey) === found.version,
        }
      : { status: 'current' },
    true,
  )
}

/** At the start of the app. A check that fails then says nothing outside Settings. */
export function checkForDesktopUpdateAtStart() {
  if (updatesItself()) {
    void checkForDesktopUpdate()
  }
}

export async function installDesktopUpdate() {
  const update = found!
  const { version } = update
  const show = (share: number | undefined) =>
    useDesktopUpdate.setState({ status: 'installing', version, share, hidden: false }, true)
  show(0)
  try {
    // The automatic backup of the open profile: the restart closes no window, which would write it.
    await update.install(show, writeAtExit)
  } catch (error) {
    console.error('Could not install the update', error)
    useDesktopUpdate.setState({ status: 'install-failed', version, hidden: false }, true)
  }
}

export function hideDesktopUpdate() {
  const update = useDesktopUpdate.getState()
  if (update.status !== 'found' && update.status !== 'install-failed') {
    return
  }
  sessionStorage.setItem(laterKey, update.version)
  useDesktopUpdate.setState({ ...update, hidden: true }, true)
}
