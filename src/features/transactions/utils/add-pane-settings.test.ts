import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { powerSync } from '@/db/database'
import type { WriteTx } from '@/db/migrations'
import { settingQuery } from '@/db/settings'
import { testDb } from '@/db/test-db'
import { useUndoStore } from '@/shared/undo/undo-store'
import { useList } from '../stores/list'
import { chooseWallet, setDate, setQuickLineText, stepDate } from './add-pane-settings'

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
  useUndoStore.setState({ message: undefined })
})
afterEach(() => vi.restoreAllMocks())

const message = () => useUndoStore.getState().message?.text

function failWrites() {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(powerSync, 'writeTransaction').mockRejectedValue(new Error('disk full'))
}

describe('add pane settings', () => {
  it('remembers the date and the unsent text apart from each other', async () => {
    await setDate('2026-12-10')
    await setQuickLineText('/taxi 20')

    const keys = await tx.getAll<{ id: string; value: string }>('SELECT id, value FROM settings')
    expect(keys.map(({ value }) => value).toSorted((a, b) => a.localeCompare(b))).toEqual(
      ['/taxi 20', '2026-12-10'].toSorted((a, b) => a.localeCompare(b)),
    )
    expect(await read('add-pane-date')).toBe('2026-12-10')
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

  it('steps the stored date, also across a new year, and from today when none is stored', async () => {
    await stepDate(-1, '2026-12-18')
    expect(await read('add-pane-date')).toBe('2026-12-17')
    await setDate('2026-12-31')
    await stepDate(1, '2026-12-18')
    expect(await read('add-pane-date')).toBe('2027-01-01')
  })

  it('brings the list back to the month of the date when the date changes', async () => {
    useList.setState({ month: '2026-09' })
    await setDate('2026-12-10')
    expect(useList.getState().month).toBeUndefined()
    useList.setState({ month: '2026-09' })
    await stepDate(1, '2026-12-18')
    expect(useList.getState().month).toBeUndefined()
  })
})

describe('chooseWallet', () => {
  it('stores a single wallet for the list and for new transactions and receipts', async () => {
    await chooseWallet('card')
    expect(await read('list-wallet')).toBe('card')
    expect(await read('add-pane-wallet')).toBe('card')
  })

  it('stores all wallets for the list only', async () => {
    await chooseWallet('card')
    await chooseWallet('')
    expect(await read('list-wallet')).toBe('')
    expect(await read('add-pane-wallet')).toBe('card')
  })

  it('stores the last of two quick choices', async () => {
    await Promise.all([chooseWallet('card'), chooseWallet('')])
    expect(await read('list-wallet')).toBe('')
    expect(await read('add-pane-wallet')).toBe('card')
  })
})

describe('a setting that cannot be saved', () => {
  it('says so when the date is set or stepped, and keeps the date', async () => {
    await setDate('2026-12-10')
    failWrites()

    await setDate('2026-12-11')
    expect(message()).toBe('Could not change the date.')

    useUndoStore.setState({ message: undefined })
    await stepDate(1, '2026-12-18')
    expect(message()).toBe('Could not change the date.')

    expect(await read('add-pane-date')).toBe('2026-12-10')
  })
})

describe('the wallet of the list that cannot be saved', () => {
  it('says so once, though two settings are written', async () => {
    failWrites()
    const said: string[] = []
    const stopListening = useUndoStore.subscribe(({ message }) => {
      if (message) {
        said.push(message.text)
      }
    })

    await chooseWallet('card')
    stopListening()

    expect(said).toEqual(['Could not change the wallet.'])
  })
})

describe('the typed line that cannot be saved', () => {
  it('says so again on each change', async () => {
    failWrites()

    await setQuickLineText('t')
    expect(message()).toBe('Could not keep the typed line.')

    useUndoStore.setState({ message: undefined })
    await setQuickLineText('ta')
    expect(message()).toBe('Could not keep the typed line.')
  })
})

it('says nothing when the settings are saved', async () => {
  await setDate('2026-12-10')
  await stepDate(1, '2026-12-18')
  await chooseWallet('card')
  await setQuickLineText('/taxi 20')

  expect(message()).toBeUndefined()
})
