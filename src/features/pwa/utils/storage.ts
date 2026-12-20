import { useStorage } from '../stores/storage'

export async function requestPersistentStorage() {
  const storage = navigator.storage
  if (!storage?.persist) {
    return useStorage.setState({ persisted: false })
  }
  useStorage.setState({ persisted: (await storage.persisted()) || (await storage.persist()) })
}
