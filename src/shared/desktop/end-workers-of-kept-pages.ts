import { dropUnsavedWork } from '../profile/unsaved-work'

/**
 * Call it before any worker is made. WebKit can keep a page that is left, for Back, with its
 * database worker, which holds the files: the page that follows then never gets past "Opening your
 * data…".
 */
export function endWorkersOfKeptPages() {
  const workers: Worker[] = []
  // PowerSync makes its worker itself and keeps it to itself, so this is the way to get hold of it.
  // eslint-disable-next-line unicorn/no-global-object-property-assignment
  globalThis.Worker = class extends Worker {
    constructor(...args: ConstructorParameters<typeof Worker>) {
      super(...args)
      workers.push(this)
    }
  }
  addEventListener('pagehide', ({ persisted }) => {
    if (persisted) {
      // At once, as closing the database takes a round trip that a kept page no longer makes.
      for (const worker of workers) {
        worker.terminate()
      }
    }
  })
  addEventListener('pageshow', ({ persisted }) => {
    if (!persisted) {
      return
    }
    // Without its workers it can do nothing.
    dropUnsavedWork()
    location.reload()
  })
}
