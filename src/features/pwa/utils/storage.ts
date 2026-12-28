import { useStorage } from '../stores/storage'

export async function requestPersistentStorage() {
  const storage = navigator.storage
  if (!storage?.persist) {
    return useStorage.setState({ persisted: false })
  }
  try {
    useStorage.setState({ persisted: (await storage.persisted()) || (await storage.persist()) })
  } catch (error) {
    console.error('Could not ask for persistent storage', error)
    useStorage.setState({ persisted: false })
  }
}
