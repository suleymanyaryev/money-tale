import { useEffect, useState, type ReactNode } from 'react'
import { watchForChanges } from '@/db/backup'
import { openDatabase } from '@/db/database'
import { Button } from '@/shared/ui/button'

type State = { status: 'opening' | 'slow' | 'ready' } | { status: 'failed'; message: string }

/** Shows the app once the database is open, so no page has to handle a missing database. */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'opening' })

  useEffect(() => {
    let active = true
    let stopWatching: (() => void) | undefined
    const slow = setTimeout(() => active && setState({ status: 'slow' }), 600)
    openDatabase()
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
          const message = error instanceof Error ? error.message : String(error)
          if (active) {
            setState({ status: 'failed', message })
          }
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
    return children
  }
  if (state.status === 'opening') {
    return null
  }
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      {state.status === 'failed' ? (
        <div role="alert" className="grid max-w-md justify-items-center gap-3">
          <h1 className="text-lg font-bold">Your data could not be opened</h1>
          <p>
            Nothing was deleted. Reload to try again. Private windows can block storage, so use a
            normal one.
          </p>
          <p className="text-sm break-words text-muted">{state.message}</p>
          <Button primary onClick={() => location.reload()}>
            Reload
          </Button>
        </div>
      ) : (
        <p role="status" className="text-muted">
          Opening your data…
        </p>
      )}
    </div>
  )
}
