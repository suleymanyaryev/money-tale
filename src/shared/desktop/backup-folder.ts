import {
  BaseDirectory,
  exists,
  mkdir,
  readDir,
  remove,
  rename,
  writeTextFile,
} from '@tauri-apps/plugin-fs'
import { isDevWindow } from './is-desktop-app'

// The dev window holds test data, which must not replace the real backup of the day.
const defaultFolder = () => (isDevWindow ? 'MoneyTale-dev' : 'MoneyTale')

// One name for every day, so that a write that was cut off leaves at most one such file.
const unfinishedName = 'money-tale-unfinished.json'

export function backupFolderText(chosenFolder: string | undefined, folder: string) {
  const around = chosenFolder ?? `Documents/${defaultFolder()}`
  return `${around}/${folder}`
}

/** A path in the folder that holds the folders of the profiles. */
const locate = (chosenFolder: string | undefined, ...parts: string[]) =>
  chosenFolder === undefined
    ? { path: [defaultFolder(), ...parts].join('/'), baseDir: BaseDirectory.Document }
    : { path: [chosenFolder, ...parts].join('/'), baseDir: undefined }

/** Also for a file of that name. The disk decides whether capital letters count. */
export function isInBackupFolder(chosenFolder: string | undefined, name: string) {
  const { path, baseDir } = locate(chosenFolder, name)
  return exists(path, { baseDir })
}

export async function makeProfileFolder(
  chosenFolder: string | undefined,
  folder: string,
  { makeBackupFolder }: { makeBackupFolder: boolean },
) {
  if (makeBackupFolder) {
    const { path, baseDir } = locate(chosenFolder)
    // `recursive` also accepts a folder that is there already.
    await mkdir(path, { baseDir, recursive: true })
  }
  if (await isInBackupFolder(chosenFolder, folder)) {
    return
  }
  // Not `recursive`, so that a missing folder around it is not made.
  const { path, baseDir } = locate(chosenFolder, folder)
  await mkdir(path, { baseDir })
}

export async function writeToBackupFolder(
  chosenFolder: string | undefined,
  folder: string,
  name: string,
  text: string,
) {
  const unfinished = locate(chosenFolder, folder, unfinishedName)
  const { path, baseDir } = locate(chosenFolder, folder, name)
  // Written in place, a write that is cut off would spoil the good file of the day.
  await writeTextFile(unfinished.path, text, { baseDir })
  await rename(unfinished.path, path, { oldPathBaseDir: baseDir, newPathBaseDir: baseDir })
}

export async function listBackupFolder(chosenFolder: string | undefined, folder: string) {
  const { path, baseDir } = locate(chosenFolder, folder)
  const entries = await readDir(path, { baseDir })
  return entries.filter(({ isFile }) => isFile).map(({ name }) => name)
}

export async function deleteFromBackupFolder(
  chosenFolder: string | undefined,
  folder: string,
  name: string,
) {
  const { path, baseDir } = locate(chosenFolder, folder, name)
  await remove(path, { baseDir })
}
