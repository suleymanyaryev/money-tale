import { relaunch } from '@tauri-apps/plugin-process'
import { check } from '@tauri-apps/plugin-updater'

export interface AppUpdate {
  version: string
  /**
   * Downloads the update, runs `beforeRestart`, installs it and opens the app again. `onProgress`
   * gets the share that is downloaded, from 0 to 1, or nothing when the size is not known.
   */
  install(
    onProgress: (share: number | undefined) => void,
    beforeRestart: () => Promise<unknown>,
  ): Promise<void>
}

/**
 * The newer version that the latest GitHub release holds, if any. It fails without a connection,
 * and when that release has no desktop app. Tauri takes only a file signed with the key of
 * `tauri.conf.json`, and only a version above this one.
 */
export async function findAppUpdate(): Promise<AppUpdate | undefined> {
  const update = await check()
  if (!update) {
    return undefined
  }
  return {
    version: update.version,
    async install(onProgress, beforeRestart) {
      let size: number | undefined
      let downloaded = 0
      await update.download((event) => {
        if (event.event === 'Started') {
          size = event.data.contentLength
        } else if (event.event === 'Progress') {
          downloaded += event.data.chunkLength
          onProgress(size ? downloaded / size : undefined)
        }
      })
      await beforeRestart()
      await update.install()
      await relaunch()
    },
  }
}
