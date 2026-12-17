import { create } from 'zustand'

/** Whether the browser promised not to clear the data by itself. */
export const useStorage = create<{ persisted: boolean | undefined }>(() => ({
  persisted: undefined,
}))

export async function requestPersistentStorage() {
  const storage = navigator.storage
  if (!storage?.persist) return useStorage.setState({ persisted: false })
  useStorage.setState({ persisted: (await storage.persisted()) || (await storage.persist()) })
}
