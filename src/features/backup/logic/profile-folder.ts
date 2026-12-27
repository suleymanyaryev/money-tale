/** The folder that the automatic backups of a profile go into, and what it was taken for. */
export interface TakenFolder {
  /** The folder that was chosen then. Absent for the one in Documents. */
  chosenFolder?: string
  profileName: string
  folder: string
}

export function folderBase(profileName: string) {
  // A dot at the start would let `..` leave the folder, and Tauri's scope allows no such name.
  const safe = profileName.replaceAll('/', '-').replace(/^\./, '-')
  // A name on disk has 255 bytes at most.
  return [...safe].slice(0, 60).join('').trimEnd()
}

export function ownFolder(
  taken: TakenFolder | undefined,
  chosenFolder: string | undefined,
  profileName: string,
) {
  return taken && taken.chosenFolder === chosenFolder && taken.profileName === profileName
    ? taken.folder
    : undefined
}
