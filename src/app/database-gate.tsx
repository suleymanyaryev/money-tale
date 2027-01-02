import { useEffect, useState, type ReactNode } from 'react'
import { watchForChanges } from '@/db/backup'
import { openDatabase } from '@/db/database'
import { DatabaseTooNewError } from '@/db/migrations'
import { backUpBeforeUpdate, BackupBeforeUpdateFailed, BackupFolderError } from '@/features/backup'
import { exitProfile, useExitKey } from '@/features/profiles'
import { useApplyTheme } from '@/features/theme'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import { DataNotOpened } from '@/shared/ui/data-not-opened'

type State =
  | { status: 'opening' | 'slow' | 'ready' }
  | { status: 'failed'; message: string; tooNew: boolean }
  | { status: 'not-backed-up'; folder: string }

/** Shows the app once the database is open, so no page has to handle a missing database. */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'opening' })

  useEffect(() => {
    let active = true
    let stopWatching: (() => void) | undefined
    const slow = setTimeout(() => active && setState({ status: 'slow' }), 600)
    // Only the desktop app can write a file by itself.
    openDatabase(isDesktopApp ? backUpBeforeUpdate : undefined)
      .then(
        () => {
          if (!active) {
            return
          }
          // Started here, above every page, so that no change can come before it.
          stopWatching = watchForChanges()
          setState({ status: 'ready' })
        },
        (error: unknown) => {
          console.error('Could not open the database', error)
          if (!active) {
            return
          }
          if (error instanceof BackupFolderError) {
            setState({ status: 'not-backed-up', folder: error.folder })
            return
          }
          const message = error instanceof Error ? error.message : String(error)
          setState({ status: 'failed', message, tooNew: error instanceof DatabaseTooNewError })
        },
      )
      .finally(() => clearTimeout(slow))
    return () => {
      active = false
      clearTimeout(slow)
      stopWatching?.()
    }
  }, [])

  if (state.status === 'ready') {
    return <InProfileTheme>{children}</InProfileTheme>
  }
  if (state.status === 'opening') {
    return null
  }
  if (state.status === 'not-backed-up') {
    return <BackupBeforeUpdateFailed folder={state.folder} />
  }
  if (state.status === 'failed') {
    return (
      <ProfileNotOpened message={state.message} needsNewerBuild={isDesktopApp && state.tooNew} />
    )
  }
  return (
    <div className="grid h-full place-content-center p-6 text-center">
      <p role="status" className="text-muted">
        Opening your data…
      </p>
    </div>
  )
}

function ProfileNotOpened(props: { message: string; needsNewerBuild: boolean }) {
  useExitKey()
  return <DataNotOpened {...props} onExit={exitProfile} />
}

// Above the first start question too: until this, the page has the theme that was last used on the
// device, which can be another profile's.
function InProfileTheme({ children }: { children: ReactNode }) {
  useApplyTheme()
  return children
}
