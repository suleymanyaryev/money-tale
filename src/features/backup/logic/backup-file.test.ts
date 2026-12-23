import { expect, it } from 'vitest'
import { backupFileName, backupText, safetyCopyName } from './backup-file'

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
