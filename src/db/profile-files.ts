// The files of a profile's database, for the screens that come before it is opened. So nothing here
// may import ./database, which creates the database as it loads.

/** PowerSync keeps each database in the root of the browser's file system, under its file name. */
export async function hasDatabaseFile(file: string) {
  const root = await navigator.storage.getDirectory()
  try {
    await root.getFileHandle(file)
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') {
      return false
    }
    throw error
  }
}
