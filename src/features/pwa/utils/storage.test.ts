import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStorage } from '../stores/storage'
import { requestPersistentStorage } from './storage'

const stubStorage = (storage: Partial<StorageManager> | undefined) =>
  vi.stubGlobal('navigator', { storage })

beforeEach(() => useStorage.setState({ persisted: undefined }))
afterEach(() => vi.unstubAllGlobals())

describe('requestPersistentStorage', () => {
  it('reports no protection when the browser cannot be asked', async () => {
    stubStorage(undefined)
    await requestPersistentStorage()
    expect(useStorage.getState().persisted).toBe(false)

    stubStorage({})
    useStorage.setState({ persisted: undefined })
    await requestPersistentStorage()
    expect(useStorage.getState().persisted).toBe(false)
  })

  it('does not ask again when storage is already protected', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    stubStorage({ persisted: () => Promise.resolve(true), persist })
    await requestPersistentStorage()
    expect(useStorage.getState().persisted).toBe(true)
    expect(persist).not.toHaveBeenCalled()
  })

  it('asks the browser when storage is not protected yet, and keeps the answer', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    stubStorage({ persisted: () => Promise.resolve(false), persist })
    await requestPersistentStorage()
    expect(persist).toHaveBeenCalledTimes(1)
    expect(useStorage.getState().persisted).toBe(true)
  })

  it('reports no protection when the browser refuses', async () => {
    stubStorage({ persisted: () => Promise.resolve(false), persist: () => Promise.resolve(false) })
    await requestPersistentStorage()
    expect(useStorage.getState().persisted).toBe(false)
  })
})
