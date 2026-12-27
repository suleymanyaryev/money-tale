import { Button } from './button'

/** Takes the whole screen, as nothing can be done without the data. */
export function DataNotOpened({ message }: { message: string }) {
  return (
    <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
      <div role="alert" className="grid max-w-md justify-items-center gap-3">
        <h1 className="text-lg font-bold">Your data could not be opened</h1>
        <p>
          Nothing was deleted. Reload to try again. Private windows can block storage, so use a
          normal one.
        </p>
        <p className="text-sm break-words text-muted">{message}</p>
        <Button primary onClick={() => location.reload()}>
          Reload
        </Button>
      </div>
    </div>
  )
}
