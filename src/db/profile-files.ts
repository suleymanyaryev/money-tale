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

// What a removal throws on a file that is held: NoModificationAllowedError, and by the file system's
// specification InvalidStateError.
const heldErrors = new Set(['NoModificationAllowedError', 'InvalidStateError'])

/**
 * Removes the database's own three files and nothing else. A page that has just gone can hold them a
 * moment longer, so a held file is tried again. A removal that succeeds does not say that no tab has
 * the database open: see that before the call.
 */
export async function removeDatabaseFiles(file: string, waitMs = 5000) {
  const root = await navigator.storage.getDirectory()
  const deadline = performance.now() + waitMs
  // The database itself first: while a connection holds it, nothing is removed.
  for (const suffix of ['', '-journal', '-wal']) {
    await removeOnceFree(root, file + suffix, deadline)
  }
}

async function removeOnceFree(root: FileSystemDirectoryHandle, name: string, deadline: number) {
  while (true) {
    try {
      await root.removeEntry(name)
      return
    } catch (error) {
      const reason = error instanceof DOMException ? error.name : undefined
      if (reason === 'NotFoundError') {
        return
      }
      if (!heldErrors.has(reason!) || performance.now() >= deadline) {
        throw error
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}
