import { save } from '@tauri-apps/plugin-dialog'
import { writeTextFile } from '@tauri-apps/plugin-fs'

export async function saveTextFile(name: string, text: string) {
  // With no folder before the name, macOS opens the window in the folder it remembers.
  const path = await save({ defaultPath: name })
  const cancelled = path === null
  if (cancelled) {
    return false
  }
  await writeTextFile(path, text)
  return true
}
