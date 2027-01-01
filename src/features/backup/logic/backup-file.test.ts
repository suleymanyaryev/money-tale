import { describe, expect, it } from 'vitest'
import {
  backupFileName,
  backupText,
  beforeUpdateFileName,
  oldBeforeUpdateBackups,
  onlyWritten,
  safetyCopyName,
} from './backup-file'

const tables = { wallets: [{ id: 'cash', name: 'Nagt pul', opening_balance: 150_025 }], tags: [] }
const text = backupText(
  { databaseVersion: 5, tables },
  { appVersion: '0.1.0', createdAt: '2026-12-20T18:04:11.482Z' },
)

it('is JSON with the marker, the versions, the time it was made and the tables', () => {
  expect(JSON.parse(text)).toEqual({
    format: 'money-tale-backup',
    databaseVersion: 5,
    appVersion: '0.1.0',
    createdAt: '2026-12-20T18:04:11.482Z',
    tables,
  })
})

it('is indented, so that it can be read', () => {
  expect(text).toContain('\n  "tables": {\n    "wallets": [\n')
})

it('is named with the day it was made', () => {
  expect(backupFileName('2026-12-20')).toBe('money-tale-2026-12-20.json')
})

it('has a name of its own as a safety copy', () => {
  expect(safetyCopyName('2026-12-20')).toBe('money-tale-2026-12-20-before-restore.json')
})

it('is named after the version that changes the data, before an update', () => {
  expect(beforeUpdateFileName('0.5.0')).toBe('money-tale-before-update-0.5.0.json')
})

it('holds only what was written, before an update, so that the older app takes it', () => {
  const data = {
    databaseVersion: 5,
    tables: { wallets: [{ id: 'cash', name: 'Cash', archived: 0, added_later: null }], added: [] },
  }

  expect(onlyWritten(data)).toEqual({
    databaseVersion: 5,
    tables: { wallets: [{ id: 'cash', name: 'Cash', archived: 0 }] },
  })
})

const file = (version: string) => `money-tale-before-update-${version}.json`

describe('the files from before an update that are no longer kept', () => {
  it('is none of three files', () => {
    expect(oldBeforeUpdateBackups([file('0.3.0'), file('0.4.0'), file('0.5.0')])).toEqual([])
  })

  it('is every file before the three newest versions, by their numbers and in any order', () => {
    const names = [file('0.10.0'), file('0.9.1'), file('0.4.0'), file('1.0.0'), file('0.9.0')]

    expect(oldBeforeUpdateBackups(names)).toEqual([file('0.4.0'), file('0.9.0')])
  })

  it('is no other file of the folder', () => {
    const names = [
      'money-tale-2026-12-20.json',
      'money-tale-unfinished.json',
      'money-tale-before-update-notes.json',
      ...['0.1.0', '0.2.0', '0.3.0', '0.4.0'].map((version) => file(version)),
    ]

    expect(oldBeforeUpdateBackups(names)).toEqual([file('0.1.0')])
  })
})
