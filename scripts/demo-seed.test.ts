import { describe, expect, it } from 'vitest'
import { isDay, shiftDate, shiftSeed } from './demo-seed'

const ids = (rows: Record<string, unknown>[] | undefined) => rows?.map(({ id }) => id)

/** December 2026 is its last month, so that is what becomes the month of today. */
const seed = {
  wallets: [{ id: 'cash', created_at: '2026-09-01T06:00:00.000Z' }],
  rates: [
    { id: 'rate-nov', start_date: '2026-11-01' },
    { id: 'rate-dec', start_date: '2026-12-15' },
  ],
  events: [{ id: 'trip', start_date: '2026-12-20', end_date: null }],
  transactions: [
    { id: 'rent', date: '2026-11-30', period_start: '2026-11', period_end: '2027-01' },
    { id: 'salary', date: '2026-12-05', created_at: '2026-12-05T09:30:00.000Z' },
    { id: 'out', date: '2026-12-10', transfer_id: 'move' },
    { id: 'in', date: '2026-12-11', transfer_id: 'move' },
    { id: 'bread', date: '2026-12-10', receipt_id: 'early' },
    { id: 'gift', date: '2026-12-31', receipt_id: 'party', note: 'Bought 2026-12-30' },
  ],
  transaction_people: [
    { id: 'tp1', transaction_id: 'salary' },
    { id: 'tp2', transaction_id: 'gift' },
  ],
  transaction_tags: [
    { id: 'tt1', transaction_id: 'salary' },
    { id: 'tt2', transaction_id: 'in' },
  ],
  receipts: [
    { id: 'early', date: '2026-12-10' },
    { id: 'party', date: '2026-12-31' },
  ],
  receipt_people: [
    { id: 'rp1', receipt_id: 'early' },
    { id: 'rp2', receipt_id: 'party' },
  ],
  receipt_tags: [
    { id: 'rt1', receipt_id: 'early' },
    { id: 'rt2', receipt_id: 'party' },
  ],
}

describe('shiftDate', () => {
  it('keeps the day of the month, over the end of a year and further', () => {
    expect(shiftDate('2026-12-05', 3)).toBe('2027-03-05')
    expect(shiftDate('2026-09-05', 27)).toBe('2028-12-05')
    expect(shiftDate('2026-01-05', -1)).toBe('2025-12-05')
  })

  it('takes the last day of a month that lacks the day', () => {
    expect(shiftDate('2026-12-31', 4)).toBe('2027-04-30')
    expect(shiftDate('2026-12-29', 2)).toBe('2027-02-28')
    expect(shiftDate('2026-12-31', 14)).toBe('2028-02-29')
  })

  it('moves a month, and a time by its day', () => {
    expect(shiftDate('2026-11', 2)).toBe('2027-01')
    expect(shiftDate('2026-12-31T18:45:10.123Z', 2)).toBe('2027-02-28T18:45:10.123Z')
  })
})

describe('shiftSeed', () => {
  it('changes nothing on the last day of the seed', () => {
    expect(shiftSeed(seed, '2026-12-31')).toEqual(seed)
  })

  it('moves every date by the same months', () => {
    const { wallets, rates, events, transactions } = shiftSeed(seed, '2027-03-31')
    expect(wallets).toEqual([{ id: 'cash', created_at: '2026-12-01T06:00:00.000Z' }])
    expect(rates?.map((row) => row.start_date)).toEqual(['2027-02-01', '2027-03-15'])
    expect(events).toEqual([{ id: 'trip', start_date: '2027-03-20', end_date: null }])
    expect(transactions?.slice(0, 2)).toEqual([
      { id: 'rent', date: '2027-02-28', period_start: '2027-02', period_end: '2027-04' },
      { id: 'salary', date: '2027-03-05', created_at: '2027-03-05T09:30:00.000Z' },
    ])
    expect(transactions?.at(-1)).toMatchObject({ date: '2027-03-31', note: 'Bought 2026-12-30' })
  })

  it('leaves out what is after today, with its links', () => {
    const tables = shiftSeed(seed, '2027-03-10')
    // Only one side of the transfer is after today, and both go.
    expect(ids(tables.transactions)).toEqual(['rent', 'salary', 'bread'])
    expect(ids(tables.transaction_people)).toEqual(['tp1'])
    expect(ids(tables.transaction_tags)).toEqual(['tt1'])
    expect(ids(tables.receipts)).toEqual(['early'])
    expect(ids(tables.receipt_people)).toEqual(['rp1'])
    expect(ids(tables.receipt_tags)).toEqual(['rt1'])
    expect(ids(tables.rates)).toEqual(['rate-nov'])
    expect(ids(tables.events)).toEqual(['trip'])
  })

  it('leaves out a receipt without lines, and the lines of one after today', () => {
    const tables = shiftSeed(
      {
        transactions: [
          { id: 'old', date: '2026-12-01' },
          { id: 'line', date: '2026-12-02', receipt_id: 'late' },
          { id: 'late-line', date: '2026-12-20', receipt_id: 'emptied' },
        ],
        receipts: [
          { id: 'late', date: '2026-12-20' },
          { id: 'emptied', date: '2026-12-02' },
        ],
      },
      '2026-12-10',
    )
    expect(ids(tables.transactions)).toEqual(['old'])
    expect(tables.receipts).toEqual([])
  })

  it('keeps the months before on the first of a month', () => {
    const { transactions } = shiftSeed(seed, '2027-01-01')
    expect(transactions).toEqual([
      { id: 'rent', date: '2026-12-30', period_start: '2026-12', period_end: '2027-02' },
    ])
  })

  it('moves no time past the end of today', () => {
    const { wallets, transactions } = shiftSeed(
      {
        wallets: [{ id: 'cash', updated_at: '2026-12-20T06:00:00.000Z' }],
        transactions: [{ id: 'a', date: '2026-12-10', created_at: '2026-12-10T21:00:00.000Z' }],
      },
      '2027-01-10',
    )
    expect(wallets?.[0]?.updated_at).toBe('2027-01-10T23:59:59.999Z')
    expect(transactions?.[0]?.created_at).toBe('2027-01-10T21:00:00.000Z')
  })

  it('refuses a date in a column that it does not know', () => {
    const tables = { ...seed, wallets: [{ id: 'cash', closed_on: '2026-12-01' }] }
    expect(() => shiftSeed(tables, '2027-01-31')).toThrow('wallets.closed_on holds the date')
  })

  it('refuses to make a demo without transactions', () => {
    expect(() => shiftSeed({ transactions: [] }, '2027-01-31')).toThrow('has no transactions')
    const late = { transactions: [{ id: 'a', date: '2026-12-20' }] }
    expect(() => shiftSeed(late, '2027-01-10')).toThrow('no transactions up to 2027-01-10')
  })
})

describe('isDay', () => {
  it('takes only a day that exists', () => {
    expect(isDay('2028-02-29')).toBe(true)
    expect(isDay('2027-02-29')).toBe(false)
    expect(isDay('2027-13-01')).toBe(false)
    expect(isDay('today')).toBe(false)
  })
})
