import { BaseDirectory, mkdir, readDir, remove, rename, writeTextFile } from '@tauri-apps/plugin-fs'
import { isDevWindow } from './is-desktop-app'

// The dev window holds test data, which must not replace the real backup of the day.
const defaultFolder = () => (isDevWindow ? 'MoneyTale-dev' : 'MoneyTale')

// One name for every day, so that a write that was cut off leaves at most one such file.
const unfinishedName = 'money-tale-unfinished.json'

export const backupFolderText = (chosenFolder: string | undefined) =>
  chosenFolder ?? `Documents/${defaultFolder()}`

const locate = (chosenFolder: string | undefined) =>
  chosenFolder === undefined
    ? { folder: defaultFolder(), baseDir: BaseDirectory.Document }
    : { folder: chosenFolder, baseDir: undefined }

export async function writeToBackupFolder(
  chosenFolder: string | undefined,
  name: string,
  text: string,
  { makeFolder }: { makeFolder: boolean },
) {
  const { folder, baseDir } = locate(chosenFolder)
  if (makeFolder) {
    // `recursive` also accepts a folder that is there already.
    await mkdir(folder, { baseDir, recursive: true })
  }
  // Written in place, a write that is cut off would spoil the good file of the day.
  await writeTextFile(`${folder}/${unfinishedName}`, text, { baseDir })
  await rename(`${folder}/${unfinishedName}`, `${folder}/${name}`, {
    oldPathBaseDir: baseDir,
    newPathBaseDir: baseDir,
  })
}

export async function listBackupFolder(chosenFolder: string | undefined) {
  const { folder, baseDir } = locate(chosenFolder)
  const entries = await readDir(folder, { baseDir })
  return entries.filter(({ isFile }) => isFile).map(({ name }) => name)
}

export async function deleteFromBackupFolder(chosenFolder: string | undefined, name: string) {
  const { folder, baseDir } = locate(chosenFolder)
  await remove(`${folder}/${name}`, { baseDir })
}
