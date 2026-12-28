import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useStorage } from '../stores/storage'
import { requestPersistentStorage } from './storage'

const stubStorage = (storage: Partial<StorageManager> | undefined) =>
  vi.stubGlobal('navigator', { storage })

beforeEach(() => useStorage.setState({ persisted: undefined }))
afterEach(() => vi.unstubAllGlobals())

const fails = () => Promise.reject(new Error('no storage'))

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

  it.each([
    ['whether storage is protected', { persisted: fails, persist: () => Promise.resolve(true) }],
    ['for protection', { persisted: () => Promise.resolve(false), persist: fails }],
  ])('logs and reports no protection when asking %s throws', async (_, storage) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    stubStorage(storage)

    await requestPersistentStorage()

    expect(useStorage.getState().persisted).toBe(false)
    expect(log).toHaveBeenCalledOnce()
    expect(useUndoStore.getState().message).toBeUndefined()
    log.mockRestore()
  })

  it('reports no protection when the browser refuses', async () => {
    stubStorage({ persisted: () => Promise.resolve(false), persist: () => Promise.resolve(false) })
    await requestPersistentStorage()
    expect(useStorage.getState().persisted).toBe(false)
  })
})
