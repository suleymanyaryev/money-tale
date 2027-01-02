import { create } from 'zustand'

export type DesktopUpdate =
  | { status: 'unchecked' | 'checking' | 'current' | 'check-failed' }
  | { status: 'found' | 'install-failed'; version: string; hidden: boolean }
  /** `share` is what is downloaded, from 0 to 1, when the size of the download is known. */
  | { status: 'installing'; version: string; share: number | undefined; hidden: false }

/** What the desktop app knows of a newer version of itself. */
export const useDesktopUpdate = create<DesktopUpdate>(() => ({ status: 'unchecked' }))
