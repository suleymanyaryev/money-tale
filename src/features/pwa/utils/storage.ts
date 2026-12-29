import { useStorage } from '../stores/storage'

const notePersisted = (persisted: boolean) => useStorage.setState({ persisted })

export async function requestPersistentStorage() {
  const storage = navigator.storage
  if (!storage?.persist) {
    return notePersisted(false)
  }
  try {
    notePersisted((await storage.persisted()) || (await storage.persist()))
  } catch (error) {
    console.error('Could not ask for persistent storage', error)
    notePersisted(false)
  }
}
