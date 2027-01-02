/** What a running update says: the share that is downloaded, or that it is being installed. */
export function downloadText(version: string, share: number | undefined) {
  if (share === undefined) {
    return `Downloading ${version}…`
  }
  return share < 1
    ? `Downloading ${version}… ${Math.floor(share * 100)}%`
    : `Installing ${version}…`
}
