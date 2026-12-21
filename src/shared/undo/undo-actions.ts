import { IntegrityError } from '../errors/integrity-error'
import { showMessage } from './undo-store'

/** Says what went wrong in the shared message, so a pane and the palette report alike. */
export async function attempt(failure: string, work: () => Promise<void>) {
  try {
    await work()
  } catch (error) {
    if (error instanceof IntegrityError) {
      showMessage(error.message)
    } else {
      console.error(failure, error)
      showMessage(`${failure}.`)
    }
  }
}

/** A refused Undo is reported; any other failure goes on to the shared "Could not undo". */
export async function undo(work: () => Promise<void>) {
  try {
    await work()
  } catch (error) {
    if (!(error instanceof IntegrityError)) {
      throw error
    }
    showMessage(`Not undone. ${error.message}`)
  }
}
