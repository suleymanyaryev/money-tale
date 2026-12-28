import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'

/**
 * The forms whose save is running, each by its `setError`. `isSubmitting` cannot tell:
 * react-hook-form drops it when the form's `values` change, as a stored row can during a save.
 */
const running = new WeakSet<object>()

/** `failure` is the form's sentence for a failure with no reason. */
export async function saveForm<Values extends FieldValues>(
  save: () => Promise<unknown>,
  failure: string,
  setError: UseFormSetError<Values>,
) {
  if (running.has(setError)) {
    return false
  }
  running.add(setError)
  try {
    await save()
    return true
  } catch (error) {
    if (error instanceof NameTakenError) {
      // A form whose database can refuse a name has a field with this name.
      setError('name' as Path<Values>, { message: error.message })
    } else if (error instanceof IntegrityError) {
      setError('root', { message: error.message })
    } else {
      console.error(failure, error)
      setError('root', { message: `${failure} Try again.` })
    }
    return false
  } finally {
    running.delete(setError)
  }
}
