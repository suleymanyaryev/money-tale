import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Just enough of a service worker for the update logic: it can change state and be messaged. */
class FakeWorker extends EventTarget {
  state = 'installing'
  postMessage = vi.fn()
  moveTo(state: string) {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
}

class FakeRegistration extends EventTarget {
  active: FakeWorker | null = null
  waiting: FakeWorker | null = null
  installing: FakeWorker | null = null
  update = vi.fn<() => Promise<void>>().mockResolvedValue()
}

class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null
  registration = new FakeRegistration()
  register = vi.fn(() => Promise.resolve(this.registration))
}

const reload = vi.fn()
let container: FakeContainer

/** The module keeps its registration between calls, so every test gets a fresh copy. */
async function load() {
  vi.resetModules()
  return { ...(await import('./update')), ...(await import('../stores/pwa')) }
}

beforeEach(() => {
  container = new FakeContainer()
  vi.stubGlobal('navigator', { serviceWorker: container })
  vi.stubGlobal('location', { reload })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('registerServiceWorker', () => {
  it('does nothing in a browser without service workers', async () => {
    vi.stubGlobal('navigator', {})
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    expect(usePwa.getState()).toMatchObject({ offlineReady: false, update: 'none' })
  })

  it('registers the worker the build produces', async () => {
    const { registerServiceWorker } = await load()
    await registerServiceWorker()
    expect(container.register).toHaveBeenCalledWith('/sw.js')
  })

  it('is not offline ready before the first worker is active', async () => {
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    expect(usePwa.getState()).toMatchObject({ offlineReady: false, update: 'none' })
  })

  it('is offline ready when a worker is already active, with no update to offer', async () => {
    container.registration.active = new FakeWorker()
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    expect(usePwa.getState()).toMatchObject({ offlineReady: true, update: 'none' })
  })

  it('offers an update that was downloaded before this page opened', async () => {
    container.registration.active = new FakeWorker()
    container.registration.waiting = new FakeWorker()
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    expect(usePwa.getState().update).toBe('waiting')
  })

  it('offers an update once a new worker has installed next to the running one', async () => {
    const reg = container.registration
    reg.active = new FakeWorker()
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()

    const next = new FakeWorker()
    reg.installing = next
    reg.dispatchEvent(new Event('updatefound'))
    expect(usePwa.getState().update).toBe('none')
    next.moveTo('installed')
    expect(usePwa.getState().update).toBe('waiting')
  })

  it('does not offer an update for the very first install', async () => {
    const reg = container.registration
    const first = new FakeWorker()
    reg.installing = first
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()

    first.moveTo('installed')
    expect(usePwa.getState().update).toBe('none')
    first.moveTo('activated')
    expect(usePwa.getState()).toMatchObject({ offlineReady: true, update: 'none' })
  })

  it('says another tab took the update when the controlling worker changes', async () => {
    container.controller = new FakeWorker()
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    container.dispatchEvent(new Event('controllerchange'))
    expect(usePwa.getState().update).toBe('replaced')
  })

  it('does not call the first takeover of an uncontrolled page an update', async () => {
    const { registerServiceWorker, usePwa } = await load()
    await registerServiceWorker()
    container.dispatchEvent(new Event('controllerchange'))
    expect(usePwa.getState().update).toBe('none')
    container.dispatchEvent(new Event('controllerchange'))
    expect(usePwa.getState().update).toBe('replaced')
  })

  it('looks for a new version every hour and when the page becomes visible', async () => {
    vi.useFakeTimers()
    const { registerServiceWorker } = await load()
    await registerServiceWorker()
    const { update } = container.registration
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000 - 1)
    expect(update).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(update).toHaveBeenCalledTimes(1)

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(update).toHaveBeenCalledTimes(1)
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(update).toHaveBeenCalledTimes(2)
  })

  it('carries on quietly when looking for a new version fails offline', async () => {
    vi.useFakeTimers()
    const { registerServiceWorker } = await load()
    await registerServiceWorker()
    container.registration.update.mockRejectedValue(new TypeError('Failed to fetch'))
    // A rejection nobody handles would fail the whole test run.
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
    expect(container.registration.update).toHaveBeenCalledTimes(1)
  })
})

describe('applyUpdate', () => {
  it('just reloads when no update is waiting', async () => {
    const { applyUpdate } = await load()
    applyUpdate()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('tells the waiting worker to take over and reloads only after it has', async () => {
    const waiting = new FakeWorker()
    container.registration.active = new FakeWorker()
    container.registration.waiting = waiting
    const { applyUpdate, registerServiceWorker } = await load()
    await registerServiceWorker()

    applyUpdate()
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(reload).not.toHaveBeenCalled()
    waiting.moveTo('activating')
    expect(reload).not.toHaveBeenCalled()
    waiting.moveTo('activated')
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
