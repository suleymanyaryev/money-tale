import { create } from 'zustand'

interface PwaState {
  /** The app is saved on this device and opens without a connection. */
  offlineReady: boolean
  /** waiting: a new version is downloaded. replaced: another tab has already switched to it. */
  update: 'none' | 'waiting' | 'replaced'
}

export const usePwa = create<PwaState>(() => ({ offlineReady: false, update: 'none' }))
