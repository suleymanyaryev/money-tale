import { backupFilePattern } from './backup-file'

const keptCount = 30

export const oldBackups = (names: string[]) =>
  names
    .filter((name) => backupFilePattern.test(name))
    .toSorted((a, b) => a.localeCompare(b))
    .slice(0, -keptCount)
