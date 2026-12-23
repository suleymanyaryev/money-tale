const inProgress = new Set<string>()

/**
 * Does nothing while one of the ids is still being deleted or changed. A second run would fail, and
 * its message would take the place of the one with Undo.
 */
export async function unlessInProgress(ids: string[], work: () => Promise<void>) {
  if (ids.some((id) => inProgress.has(id))) {
    return
  }
  for (const id of ids) {
    inProgress.add(id)
  }
  try {
    await work()
  } finally {
    for (const id of ids) {
      inProgress.delete(id)
    }
  }
}
