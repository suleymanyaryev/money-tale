import { describe, expect, it } from 'vitest'
import { checkBackup } from './restore-check'

const app = {
  databaseVersion: 5,
  columns: {
    wallets: {
      name: 'TEXT',
      currency: 'TEXT',
      opening_balance: 'INTEGER',
      position: 'INTEGER',
      archived: 'INTEGER',
    },
    transactions: {
      wallet_id: 'TEXT',
      date: 'TEXT',
      amount: 'INTEGER',
      rate: 'REAL',
      original_currency: 'TEXT',
    },
    tags: { name: 'TEXT' },
    rates: { currency: 'TEXT' },
    data_settings: { value: 'TEXT' },
  },
}

const cash = {
  id: 'cash',
  name: 'Nagt pul',
  currency: 'TMT',
  opening_balance: 150_000,
  position: 1,
  archived: 0,
}
const dollars = { ...cash, id: 'usd', name: 'Dollars', currency: 'USD', position: 0 }
const old = { ...cash, id: 'old', name: 'Old card', position: 2, archived: 1 }

const spent = (id: string, walletId: string, amount: number, date: string) => ({
  id,
  wallet_id: walletId,
  date,
  amount,
  rate: 1,
})

const tables = {
  wallets: [cash, dollars, old],
  transactions: [
    spent('1', 'cash', -2500, '2026-12-19'),
    spent('2', 'cash', -1000, '2026-12-03'),
    spent('3', 'usd', 4000, '2026-12-11'),
    spent('4', 'old', -900, '2026-11-30'),
  ],
  tags: [],
}

const file = (changes: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: 'money-tale-backup',
    databaseVersion: 5,
    appVersion: '0.1.0',
    createdAt: '2026-12-20T18:04:11.482Z',
    tables,
    ...changes,
  })

const check = (text: string) => checkBackup(text, app)

describe('a good file', () => {
  it('gives what it holds, to restore', () => {
    expect(check(file())).toMatchObject({
      ok: true,
      backup: { databaseVersion: 5, createdAt: '2026-12-20T18:04:11.482Z', tables },
    })
  })

  it('is summed up: when it was made, its transactions, and each wallet with its balance', () => {
    expect(check(file())).toHaveProperty('summary', {
      madeAt: '2026-12-20T18:04:11.482Z',
      transactions: 4,
      wallets: [
        { id: 'usd', name: 'Dollars', currency: 'USD', balance: 154_000 },
        { id: 'cash', name: 'Nagt pul', currency: 'TMT', balance: 146_500 },
      ],
      lastTransaction: '2026-12-19',
    })
  })

  it('has no last transaction when it has none', () => {
    expect(check(file({ tables: { wallets: [cash] } }))).toHaveProperty('summary', {
      madeAt: '2026-12-20T18:04:11.482Z',
      transactions: 0,
      wallets: [{ id: 'cash', name: 'Nagt pul', currency: 'TMT', balance: 150_000 }],
      lastTransaction: null,
    })
  })

  it('may be older: a lower version, without a table and without a column', () => {
    const older = {
      databaseVersion: 1,
      tables: { wallets: [{ id: 'cash', name: 'Cash', currency: 'TMT' }] },
    }
    expect(check(file(older))).toMatchObject({
      ok: true,
      backup: older,
      summary: { wallets: [{ balance: 0 }], transactions: 0 },
    })
  })

  it('may hold an empty value in any column', () => {
    const empty = { id: '1', wallet_id: null, date: null, amount: null, rate: null }
    expect(check(file({ tables: { transactions: [empty] } }))).toMatchObject({ ok: true })
  })
})

const refused = (refusal: string) => ({ ok: false, refusal })

describe('a file that is refused', () => {
  it.each([
    ['is not JSON', 'date,amount\n2026-12-20,5'],
    ['is cut off', file().slice(0, 100)],
    ['is JSON of something else', '{"tables":{}}'],
    ['is a list', '[1, 2]'],
    ['is only null', 'null'],
    ['has another marker', file({ format: 'money-lover' })],
  ])('is not a backup when it %s', (_, text) => {
    expect(check(text)).toEqual(refused('not-backup'))
  })

  const row = (changes: object) => file({ tables: { transactions: [{ id: '1', ...changes }] } })

  it.each([
    ['has no tables', file({ tables: undefined })],
    ['has a list in the place of the tables', file({ tables: [] })],
    ['has no database version', file({ databaseVersion: undefined })],
    ['has a database version that no app wrote', file({ databaseVersion: 0 })],
    ['has no time it was made', file({ createdAt: undefined })],
    ['has a time that is none', file({ createdAt: 'yesterday' })],
    ['has a table that is no list', file({ tables: { tags: {} } })],
    ['has a row that is no row', file({ tables: { tags: ['home'] } })],
    ['has a row that is empty', file({ tables: { tags: [null] } })],
    ['has a row without an id', file({ tables: { tags: [{ name: 'home' }] } })],
    ['has a row with a number for an id', file({ tables: { tags: [{ id: 7 }] } })],
    ['has a number where text belongs', row({ date: 20_261_220 })],
    ['has text where a number belongs', row({ amount: '-25.00' })],
    ['has a part of a minor unit', row({ amount: -2500.5 })],
    ['has a whole number too large to keep exactly', row({ amount: 2 ** 60 })],
    ['has text where a rate belongs', row({ rate: '19.5' })],
    ['has a value that is neither text nor a number', row({ date: true })],
    [
      'has a wallet without a currency',
      file({ tables: { wallets: [{ id: 'cash', name: 'Cash' }] } }),
    ],
    [
      'has a rate with an empty currency',
      file({ tables: { rates: [{ id: '1', currency: null }] } }),
    ],
  ])('is damaged when it %s', (_, text) => {
    expect(check(text)).toEqual(refused('damaged'))
  })

  it.each([
    ['has a higher database version', file({ databaseVersion: 6 })],
    ['has a table the app does not know', file({ tables: { budgets: [] } })],
    ['has a column the app does not know', row({ photo: 'receipt.jpg' })],
    ['has a column named as a part of every object', row({ constructor: null })],
    [
      'has a wallet in a currency the app does not know',
      file({ tables: { wallets: [{ ...cash, currency: 'CHF' }] } }),
    ],
    [
      'has a main currency the app does not know',
      file({ tables: { data_settings: [{ id: 'main_currency', value: 'CHF' }] } }),
    ],
    ['has an original currency the app does not know', row({ original_currency: 'CHF' })],
    [
      'has a rate of a currency the app does not know',
      file({ tables: { rates: [{ id: '1', currency: 'CHF' }] } }),
    ],
  ])('is from a newer app when it %s', (_, text) => {
    expect(check(text)).toEqual(refused('newer'))
  })
})
