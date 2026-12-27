import { getCurrentWindow } from '@tauri-apps/api/window'

/** The window waits for the work, and stays open when the work fails. */
export function beforeWindowCloses(work: () => Promise<void>) {
  const listening = getCurrentWindow().onCloseRequested(work)
  return () => void listening.then((stop) => stop())
}
