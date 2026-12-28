import { IntegrityError } from './integrity-error'

/** For an edit in place, which shows the reason where it was typed. */
export async function refusalOf(write: () => Promise<unknown>, fallback: string) {
  try {
    await write()
    return undefined
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error(fallback, error)
    return fallback
  }
}
