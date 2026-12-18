import { create } from 'zustand'

interface PwaState {
  /** The app is saved on this device and opens without a connection. */
  offlineReady: boolean
  /** waiting: a new version is downloaded. replaced: another tab has already switched to it. */
  update: 'none' | 'waiting' | 'replaced'
}

export const usePwa = create<PwaState>(() => ({ offlineReady: false, update: 'none' }))

let registration: ServiceWorkerRegistration | undefined
const hourly = 60 * 60 * 1000

/**
 * Registers the service worker. A new version never reloads the page by itself, in this tab or any
 * other: it only shows a prompt, so nothing being typed is lost.
 */
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  const container = navigator.serviceWorker
  let controlled = Boolean(container.controller)

  container.addEventListener('controllerchange', () => {
    if (controlled) usePwa.setState({ update: 'replaced' })
    controlled = true
  })

  registration = await container.register('/sw.js')
  const reg = registration
  if (reg.active) usePwa.setState({ offlineReady: true })
  if (reg.waiting && reg.active) usePwa.setState({ update: 'waiting' })

  const follow = (worker: ServiceWorker | null) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && reg.active) usePwa.setState({ update: 'waiting' })
      if (worker.state === 'activated') usePwa.setState({ offlineReady: true })
    })
  follow(reg.installing)
  reg.addEventListener('updatefound', () => follow(reg.installing))

  setInterval(() => void checkForUpdate(), hourly)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForUpdate()
  })
}

async function checkForUpdate() {
  // Fails without a connection, which is fine: the next check tries again.
  await registration?.update().catch(() => undefined)
}

/** Called only when the user accepts the update. */
export function applyUpdate() {
  const waiting = registration?.waiting
  if (!waiting) return location.reload()
  waiting.addEventListener('statechange', () => {
    if (waiting.state === 'activated') location.reload()
  })
  waiting.postMessage({ type: 'SKIP_WAITING' })
}
