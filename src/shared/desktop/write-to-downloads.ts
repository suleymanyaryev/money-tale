import { BaseDirectory, exists, writeTextFile } from '@tauri-apps/plugin-fs'

const baseDir = BaseDirectory.Download

export async function writeToDownloads(name: string, text: string) {
  const dot = name.lastIndexOf('.')
  let freeName = name
  let number = 1
  while (await exists(freeName, { baseDir })) {
    number++
    freeName = `${name.slice(0, dot)}-${number}${name.slice(dot)}`
  }
  // Should the name be taken since, this fails instead of replacing that file.
  await writeTextFile(freeName, text, { baseDir, createNew: true })
  return freeName
}
