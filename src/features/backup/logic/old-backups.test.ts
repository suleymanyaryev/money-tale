import { expect, it } from 'vitest'
import { oldBackups } from './old-backups'

const november = Array.from(
  { length: 30 },
  (_, day) => `money-tale-2026-11-${String(day + 1).padStart(2, '0')}.json`,
)

it('is none of 30 files', () => {
  expect(oldBackups(november)).toEqual([])
})

it('is every file before the newest 30 by the date in the name, in any order', () => {
  const names = [
    'money-tale-2026-12-01.json',
    ...november.toReversed(),
    'money-tale-2025-12-31.json',
  ]

  expect(oldBackups(names)).toEqual(['money-tale-2025-12-31.json', 'money-tale-2026-11-01.json'])
})

it.each([
  'money-tale-2020-01-01-before-restore.json',
  'money-tale-2020-01-01-before-restore-2.json',
  'money-tale-transactions-2020-01-01.csv',
  'money-tale-2020-01-01 (1).json',
  'money-tale-2020-01-01-2.json',
  'money-tale-2020-01-01.json.bak',
  'copy of money-tale-2020-01-01.json',
  'money-tale-2020-1-1.json',
  'money-tale-.json',
  'notes.txt',
])('never holds %s, and does not count it', (name) => {
  expect(oldBackups([name, ...november])).toEqual([])
  expect(oldBackups([name, ...november, 'money-tale-2026-12-01.json'])).toEqual([
    'money-tale-2026-11-01.json',
  ])
})
