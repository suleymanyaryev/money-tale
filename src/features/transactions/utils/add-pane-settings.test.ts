import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WriteTx } from '@/db/migrations'
import { settingQuery } from '@/db/settings'
import { testDb } from '@/db/test-db'
import { setDate, setQuickLineText, setWalletId } from './add-pane-settings'

vi.mock('@/db/database', async () => {
  const { databaseMock } = await import('@/db/test-db')
  return databaseMock()
})

let tx: WriteTx

async function read(key: string) {
  const { sql, parameters } = settingQuery(key).compile()
  const row = await tx.getOptional<{ value: string }>(sql, [...parameters])
  return row?.value
}

beforeEach(() => {
  tx = testDb()
})

describe('add pane settings', () => {
  it('remembers the date, the wallet and the unsent text apart from each other', async () => {
    await setDate('2026-12-10')
    await setWalletId('card')
    await setQuickLineText('/taxi 20')

    const keys = await tx.getAll<{ id: string; value: string }>('SELECT id, value FROM settings')
    expect(keys.map(({ value }) => value).toSorted((a, b) => a.localeCompare(b))).toEqual(
      ['/taxi 20', '2026-12-10', 'card'].toSorted((a, b) => a.localeCompare(b)),
    )
    expect(await read('add-pane-date')).toBe('2026-12-10')
    expect(await read('add-pane-wallet')).toBe('card')
    expect(await read('quick-line-text')).toBe('/taxi 20')
  })

  it('replaces the text on every change and keeps an empty text', async () => {
    await setQuickLineText('/t')
    await setQuickLineText('/ta')
    expect(await read('quick-line-text')).toBe('/ta')
    await setQuickLineText('')
    expect(await read('quick-line-text')).toBe('')
  })

  it('keeps the date set on an earlier day, with no other change', async () => {
    await setDate('2026-11-30')
    await setDate('2026-12-01')
    expect(await read('add-pane-date')).toBe('2026-12-01')
  })
})
