import { getCurrentWindow } from '@tauri-apps/api/window'

const nothing = () => Promise.resolve()
let beforeClose: () => Promise<void> = nothing

/**
 * Every page calls this as it starts, also one with nothing to do before the window goes. Tauri
 * keeps the listener of a page that was left or reloaded, and leaves the closing to it.
 */
export function listenForWindowClose() {
  void getCurrentWindow().onCloseRequested(() => beforeClose())
}

/** The window waits for the work, and stays open when the work fails. */
export function beforeWindowCloses(work: () => Promise<void>) {
  beforeClose = work
  return () => {
    beforeClose = nothing
  }
}
