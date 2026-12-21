import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mainCurrencyQuery, setMainCurrency, transactionsExistQuery } from './data-settings'
import { IntegrityError } from './integrity'
import type { WriteTx } from './migrations'
import { saveSetting } from './settings'
import { testDb } from './test-db'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function readMainCurrency() {
  const { sql, parameters } = mainCurrencyQuery.compile()
  return tx.getOptional<{ value: string }>(sql, [...parameters])
}

beforeEach(() => {
  tx = testDb()
})

describe('main currency', () => {
  it('is not there on a database that has never chosen one', async () => {
    expect(await readMainCurrency()).toBeNull()
  })

  it('is read back after it was set', async () => {
    await setMainCurrency('TMT')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('can be changed, and still has one row', async () => {
    await setMainCurrency('TMT')
    await setMainCurrency('USD')
    expect(await readMainCurrency()).toEqual({ value: 'USD' })
    expect(await tx.getOptional('SELECT COUNT(*) AS total FROM data_settings')).toEqual({
      total: 1,
    })
  })

  it('is kept apart from the device settings', async () => {
    await saveSetting('theme', 'dark')
    expect(await readMainCurrency()).toBeNull()

    await setMainCurrency('EUR')
    expect(await tx.getOptional('SELECT id, value FROM settings')).toEqual({
      id: 'theme',
      value: 'dark',
    })
  })

  it('is not read from a device setting with the same key', async () => {
    await saveSetting('main_currency', 'USD')
    expect(await readMainCurrency()).toBeNull()
  })
})

const saveUsdRate = () =>
  tx.execute(
    "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, 'USD', 19.5, '2026-11-01', 'now', 'now')",
    [crypto.randomUUID()],
  )

describe('main currency with rates', () => {
  it('is set when there is none, also when rates exist', async () => {
    await saveUsdRate()
    await setMainCurrency('TMT')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('cannot be changed while a rate is saved, because every rate is in it', async () => {
    await setMainCurrency('TMT')
    await saveUsdRate()
    await expect(setMainCurrency('EUR')).rejects.toThrow(IntegrityError)
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('accepts the same currency again while a rate is saved', async () => {
    await setMainCurrency('TMT')
    await saveUsdRate()
    await setMainCurrency('TMT')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('can be changed again once the rates are gone', async () => {
    await setMainCurrency('TMT')
    await saveUsdRate()
    await tx.execute('DELETE FROM rates')
    await setMainCurrency('EUR')
    expect(await readMainCurrency()).toEqual({ value: 'EUR' })
  })
})

const addTransaction = async () => {
  await tx.execute(
    "INSERT INTO wallets (id, name, currency, opening_balance, position, archived, created_at, updated_at) VALUES ('w', 'Cash', 'TMT', 0, 0, 0, 'now', 'now')",
  )
  await tx.execute(
    "INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES ('t', '2026-12-18', 'w', -100, 1, NULL, NULL, '', 0, 'now', 'now')",
  )
}

describe('main currency with transactions', () => {
  it('cannot be changed, and says why', async () => {
    await setMainCurrency('TMT')
    await addTransaction()
    const failure = setMainCurrency('EUR')
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.toThrow('transactions')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('accepts the same currency again', async () => {
    await setMainCurrency('TMT')
    await addTransaction()
    await setMainCurrency('TMT')
    expect(await readMainCurrency()).toEqual({ value: 'TMT' })
  })

  it('is told apart by a query that says whether any transaction exists', async () => {
    const { sql, parameters } = transactionsExistQuery.compile()
    expect(await tx.getAll(sql, [...parameters])).toEqual([])
    await addTransaction()
    expect(await tx.getAll(sql, [...parameters])).toHaveLength(1)
  })
})
