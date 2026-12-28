import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from './button'

interface DataNotOpenedProps {
  message: string
  /** The desktop app holds its own code, so only a new build of it can read newer data. */
  needsNewerBuild?: boolean
  /** Given when there is an open profile to leave. */
  onExit?: () => void
}

/** Takes the whole screen, as nothing can be done without the data. */
export function DataNotOpened({ message, needsNewerBuild, onExit }: DataNotOpenedProps) {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      <div role="alert" className="grid max-w-md justify-items-center gap-3">
        <h1 className="text-lg font-bold">Your data could not be opened</h1>
        {needsNewerBuild ? (
          <p>
            Nothing was deleted. Your data was saved by a newer version of Money Tale. Build the
            newer version of the app and open it.
          </p>
        ) : (
          <>
            <p>
              Nothing was deleted. Reload to try again. Private windows can block storage, so use a
              normal one.
            </p>
            <p className="text-sm break-words text-muted">{message}</p>
            <Button primary onClick={() => location.reload()}>
              Reload
            </Button>
          </>
        )}
        {onExit && (
          <Button onClick={onExit}>
            Exit profile
            <KeyPill command="exit-profile" />
          </Button>
        )}
      </div>
    </div>
  )
}
