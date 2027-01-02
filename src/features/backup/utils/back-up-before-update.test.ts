import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  backupColumns,
  latestVersion,
  noteChange,
  readAutomaticBackupState,
  readLastBackup,
  saveBackupFolder,
  saveTakenFolder,
  takeBackupData,
  watchForChanges,
} from '@/db/backup'
import { migrations, runMigrations, type WriteTx } from '@/db/migrations'
import { testDb } from '@/db/test-db'
import { keyFromPassword } from '@/shared/password/password-key'
import { openProtectedBackup, readProtectedBackup } from '@/shared/password/protected-backup'
import { setTabProfile } from '@/shared/profile/tab-profile'
import { checkBackup } from '../logic/restore-check'
import { backUpBeforeUpdate } from './back-up-before-update'
import { BackupFolderError } from './profile-folder'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})

/** The text of a file, or null for a folder, under its whole path. */
const disk = vi.hoisted(() => new Map<string, string | null>())
const folderIsGone = vi.hoisted(() => ({ now: false }))
vi.mock('@/shared/desktop/backup-folder', () => {
  type Folder = string | undefined
  const inDocuments = 'Documents/MoneyTale'
  const noSuchFile = () => Promise.reject(new Error('No such file or directory'))
  return {
    backupFolderText: (chosen: Folder, folder: string) => `${chosen ?? inDocuments}/${folder}`,
    isInBackupFolder: (chosen: Folder, name: string) =>
      Promise.resolve(disk.has(`${chosen ?? inDocuments}/${name}`)),
    makeProfileFolder: (chosen: Folder = inDocuments, folder: string) => {
      if (folderIsGone.now) {
        return noSuchFile()
      }
      disk.set(`${chosen}/${folder}`, null)
      return Promise.resolve()
    },
    writeToBackupFolder: (
      chosen: Folder = inDocuments,
      folder: string,
      name: string,
      text: string,
    ) => {
      disk.set(`${chosen}/${folder}/${name}`, text)
      return Promise.resolve()
    },
    listBackupFolder: (chosen: Folder = inDocuments, folder: string) =>
      Promise.resolve(
        [...disk.keys()]
          .filter((path) => path.startsWith(`${chosen}/${folder}/`))
          .map((path) => path.slice(`${chosen}/${folder}/`.length)),
      ),
    deleteFromBackupFolder: (chosen: Folder = inDocuments, folder: string, name: string) => {
      disk.delete(`${chosen}/${folder}/${name}`)
      return Promise.resolve()
    },
  }
})

const main = 'Documents/MoneyTale/Main'
const fileName = 'money-tale-before-update-0.5.0.json'
const written = () => disk.get(`${main}/${fileName}`)
const filesOf = (folder: string) =>
  [...disk]
    .filter(([path, text]) => text !== null && path.startsWith(`${folder}/`))
    .map(([path]) => path)
    .toSorted((a, b) => a.localeCompare(b))

let tx: WriteTx

/** A profile that the version before this one last opened. */
async function olderProfile() {
  tx = testDb()
  await runMigrations(tx, migrations.slice(0, -1))
  watchForChanges()
}

const enterWallet = (name: string) =>
  tx.execute('INSERT INTO wallets (id, name, currency, opening_balance) VALUES (?, ?, ?, ?)', [
    name.toLowerCase(),
    name,
    'TMT',
    500,
  ])

const walletsIn = (text: string) =>
  (JSON.parse(text) as { tables: { wallets: { name: string }[] } }).tables.wallets.map(
    ({ name }) => name,
  )

beforeEach(async () => {
  disk.clear()
  folderIsGone.now = false
  localStorage.setItem(
    'profiles',
    JSON.stringify({ profiles: [{ id: 'real', name: 'Main', file: 'real.db' }] }),
  )
  setTabProfile({ id: 'real', file: 'real.db' })
  await olderProfile()
})

describe('the backup before an update', () => {
  it('is the data as it was, in the folder of the profile, named after this version', async () => {
    await enterWallet('Cash')

    await backUpBeforeUpdate('0.5.0')

    expect(filesOf(main)).toEqual([`${main}/${fileName}`])
    expect(walletsIn(written()!)).toEqual(['Cash'])
    expect(JSON.parse(written()!)).toHaveProperty('databaseVersion', latestVersion - 1)
  })

  it('is taken in by an app that knows fewer tables and columns', async () => {
    await enterWallet('Cash')
    await backUpBeforeUpdate('0.5.0')
    // Without a table and a column that this profile has never written.
    const columns = Object.fromEntries(
      Object.entries(backupColumns)
        .filter(([table]) => table !== 'transactions')
        .map(([table, types]) => [
          table,
          Object.fromEntries(
            Object.entries(types).filter(
              ([column]) => table !== 'wallets' || column !== 'archived',
            ),
          ),
        ]),
    )
    const older = { databaseVersion: latestVersion - 1, columns }

    expect(checkBackup(written()!, older)).toHaveProperty('ok', true)
  })

  it('is not written for a profile with no wallets and no transactions', async () => {
    await backUpBeforeUpdate('0.5.0')

    expect(disk.size).toBe(0)
  })

  it('is not the last backup, and leaves the marks of a change on', async () => {
    await enterWallet('Cash')
    await noteChange()

    await backUpBeforeUpdate('0.5.0')

    expect(await readLastBackup()).toBeUndefined()
    expect(await readAutomaticBackupState()).toMatchObject({
      changed: true,
      lastAutomaticBackupAt: undefined,
    })
    expect(await takeBackupData('before-update')).toHaveProperty('wasChanged', true)
  })

  it('keeps the first file when the change failed after it and the profile is opened again', async () => {
    await enterWallet('Cash')
    await backUpBeforeUpdate('0.5.0')
    await enterWallet('Card')

    await backUpBeforeUpdate('0.5.0')

    expect(walletsIn(written()!)).toEqual(['Cash'])
  })

  it('goes into the chosen folder', async () => {
    await enterWallet('Cash')
    await saveBackupFolder('/Volumes/Stick')

    await backUpBeforeUpdate('0.5.0')

    expect(filesOf('/Volumes/Stick')).toEqual([`/Volumes/Stick/Main/${fileName}`])
  })

  it('is a protected backup for a profile with a password', async () => {
    const salt = '000102030405060708090a0b0c0d0e0f'
    const key = await keyFromPassword('sesame', salt)
    setTabProfile({ id: 'real', file: 'real.db', encryption: { key, salt } })
    await enterWallet('Cash')

    await backUpBeforeUpdate('0.5.0')

    expect(written()).not.toContain('"Cash"')
    const file = readProtectedBackup(written()!)
    const opened = await openProtectedBackup(
      file as Exclude<typeof file, string | undefined>,
      'sesame',
    )
    expect(walletsIn(opened!)).toEqual(['Cash'])
  })

  it('fails with the folder that could not be written, so that the data is not changed', async () => {
    await enterWallet('Cash')
    folderIsGone.now = true

    const failure = await backUpBeforeUpdate('0.5.0').catch((error: unknown) => error)

    expect(failure).toBeInstanceOf(BackupFolderError)
    expect(failure).toHaveProperty('folder', main)
    expect(disk.size).toBe(0)
  })

  it('leaves the files of the three newest versions, and every daily file', async () => {
    await enterWallet('Cash')
    const earlier = ['0.0.1', '0.0.2', '0.0.3'].map(
      (version) => `${main}/money-tale-before-update-${version}.json`,
    )
    const daily = `${main}/money-tale-2026-12-01.json`
    disk.set(main, null)
    for (const path of [...earlier, daily]) {
      disk.set(path, '{}')
    }
    await saveTakenFolder(JSON.stringify({ profileName: 'Main', folder: 'Main' }))

    await backUpBeforeUpdate('0.5.0')

    expect(filesOf(main)).toEqual([daily, earlier[1], earlier[2], `${main}/${fileName}`])
  })
})
