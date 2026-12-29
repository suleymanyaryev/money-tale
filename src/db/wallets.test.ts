import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { deleteMany, restoreMany } from './many-transactions'
import type { WriteTx } from './migrations'
import { testDb } from './test-db'
import { changeTransaction, undoAdd } from './transactions'
import {
  archiveWallet,
  countWallet,
  deleteWallet,
  moveWallet,
  restoreWallet,
  saveWallet,
  unarchiveWallet,
  usedCurrenciesQuery,
  walletsQuery,
  walletUsesQuery,
} from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})

let tx: WriteTx

async function readWallets() {
  const { sql, parameters } = walletsQuery.compile()
  return tx.getAll<{
    name: string
    currency: string
    openingBalance: number
    balance: number
    archived: number
  }>(sql, [...parameters])
}

const names = async () => {
  const rows = await readWallets()
  return rows.map((row) => row.name)
}
const wallet = (name: string, extra = {}) => ({
  name,
  currency: 'TMT' as const,
  openingBalance: 0,
  ...extra,
})

const addTransaction = (walletId: string, amount: number) =>
  tx.execute(
    'INSERT INTO transactions (id, date, wallet_id, amount, rate, category_id, item_id, note, to_finish, created_at, updated_at) VALUES (?, ?, ?, ?, 1, NULL, NULL, ?, 0, ?, ?)',
    [crypto.randomUUID(), '2026-12-18', walletId, amount, '', 'now', 'now'],
  )

beforeEach(() => {
  tx = testDb()
})

const three = async () => [
  await saveWallet(wallet('Cash')),
  await saveWallet(wallet('Card')),
  await saveWallet(wallet('Savings')),
]

describe('wallets', () => {
  it('starts with none', async () => {
    expect(await readWallets()).toEqual([])
  })

  it('shows a saved wallet with its balance, which is the opening balance before any transaction', async () => {
    await saveWallet(wallet('Cash', { currency: 'USD', openingBalance: 150_025 }))
    expect(await readWallets()).toEqual([
      expect.objectContaining({ name: 'Cash', currency: 'USD', balance: 150_025, archived: 0 }),
    ])
  })

  it('works out the balance as the opening balance plus its own transactions', async () => {
    const cash = await saveWallet(wallet('Cash', { openingBalance: 10_000 }))
    const card = await saveWallet(wallet('Card'))
    await addTransaction(cash, -2500)
    await addTransaction(cash, 700)
    await addTransaction(card, -300)

    expect(await readWallets()).toEqual([
      expect.objectContaining({ name: 'Cash', balance: 8200 }),
      expect.objectContaining({ name: 'Card', balance: -300 }),
    ])
  })

  it('moves the balance by as much as the opening balance changes, and not when saved as it is', async () => {
    const id = await saveWallet(wallet('Cash', { openingBalance: 10_000 }))
    await addTransaction(id, -2500)
    const [before] = await readWallets()
    expect(before).toMatchObject({ openingBalance: 10_000, balance: 7500 })

    await saveWallet(wallet('Purse', { id, openingBalance: before!.openingBalance }))
    expect(await readWallets()).toEqual([
      expect.objectContaining({ name: 'Purse', openingBalance: 10_000, balance: 7500 }),
    ])

    await saveWallet(wallet('Purse', { id, openingBalance: 10_400 }))
    expect(await readWallets()).toEqual([
      expect.objectContaining({ openingBalance: 10_400, balance: 7900 }),
    ])
  })

  it('keeps a negative opening balance as it is', async () => {
    await saveWallet(wallet('Card', { openingBalance: -4000 }))
    const [row] = await readWallets()
    expect(row?.balance).toBe(-4000)
  })

  it('lists wallets in the order they were added, each last', async () => {
    await saveWallet(wallet('Cash'))
    await saveWallet(wallet('Card'))
    await saveWallet(wallet('Savings'))
    expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
  })

  it('puts a new wallet after the highest position, also when earlier ones are gone', async () => {
    await saveWallet(wallet('Cash'))
    await saveWallet(wallet('Card'))
    await tx.execute("DELETE FROM wallets WHERE name = 'Cash'")
    await saveWallet(wallet('Savings'))
    expect(await names()).toEqual(['Card', 'Savings'])
  })

  it('makes an id, the times and an unarchived wallet for each one', async () => {
    const first = await saveWallet(wallet('Cash'))
    const second = await saveWallet(wallet('Card'))
    expect(first).not.toBe(second)
    const { created_at, updated_at, ...rest } = (await tx.getOptional<Record<string, unknown>>(
      'SELECT * FROM wallets WHERE id = ?',
      [first],
    ))!
    expect(rest).toEqual({
      id: first,
      name: 'Cash',
      currency: 'TMT',
      opening_balance: 0,
      position: 0,
      archived: 0,
    })
    expect(created_at).toMatch(/^\d{4}-\d\d-\d\dT/)
    expect(updated_at).toBe(created_at)
  })

  it('trims the name', async () => {
    await saveWallet(wallet('  Cash  '))
    expect(await names()).toEqual(['Cash'])
  })

  describe('the currency of a wallet with transactions', () => {
    it('is refused when it changes', async () => {
      const id = await saveWallet(wallet('Cash'))
      await addTransaction(id, -100)
      const failure = saveWallet(wallet('Cash', { id, currency: 'USD' }))
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow('currency cannot change')
      const stored = await rowOf(id)
      expect(stored?.currency).toBe('TMT')
    })

    it('stays as it is while the name and opening balance change', async () => {
      const id = await saveWallet(wallet('Cash'))
      await addTransaction(id, -100)
      await saveWallet(wallet('Purse', { id, openingBalance: 900 }))
      expect(await names()).toEqual(['Purse'])
    })

    it('changes freely while there are no transactions', async () => {
      const id = await saveWallet(wallet('Cash'))
      const other = await saveWallet(wallet('Card'))
      await addTransaction(other, -100)
      await saveWallet(wallet('Cash', { id, currency: 'USD' }))
      const stored = await rowOf(id)
      expect(stored?.currency).toBe('USD')
    })
  })

  describe('refusing', () => {
    it.each(['', ' '.repeat(3)])('refuses the empty name %j', async (name) => {
      await expect(saveWallet(wallet(name))).rejects.toThrow(IntegrityError)
      expect(await readWallets()).toEqual([])
    })

    it.each([
      ['Cash', 'Cash'],
      ['Cash', 'cash'],
      ['Cash', ' CASH '],
      ['Наличные', 'наличные'],
      ['наличные', 'НАЛИЧНЫЕ'],
    ])('refuses %j when a wallet is already called %j', async (existing, again) => {
      await saveWallet(wallet(existing))
      await expect(saveWallet(wallet(again))).rejects.toThrow(IntegrityError)
    })

    it('leaves the list as it was after a refusal', async () => {
      await saveWallet(wallet('Cash', { openingBalance: 100 }))
      await expect(saveWallet(wallet('cash', { openingBalance: 999 }))).rejects.toThrow()
      expect(await readWallets()).toEqual([expect.objectContaining({ name: 'Cash', balance: 100 })])
    })

    it('counts an archived wallet as using its name', async () => {
      await saveWallet(wallet('Old'))
      await tx.execute("UPDATE wallets SET archived = 1 WHERE name = 'Old'")
      await expect(saveWallet(wallet('old'))).rejects.toThrow(IntegrityError)
    })

    it('refuses to edit a wallet that is not there', async () => {
      await expect(saveWallet({ ...wallet('Cash'), id: 'gone' })).rejects.toThrow(IntegrityError)
    })
  })

  describe('editing', () => {
    it('changes the name, currency and opening balance, and keeps the place and the first time', async () => {
      await saveWallet(wallet('Cash'))
      const id = await saveWallet(wallet('Card'))
      await saveWallet(wallet('Savings'))
      const before = await tx.getOptional<{ created_at: string }>(
        'SELECT created_at FROM wallets WHERE id = ?',
        [id],
      )

      const saved = await saveWallet({
        id,
        name: 'Dollar card',
        currency: 'USD',
        openingBalance: 5000,
      })

      expect(saved).toBe(id)
      expect(await readWallets()).toEqual([
        expect.objectContaining({ name: 'Cash' }),
        expect.objectContaining({ name: 'Dollar card', currency: 'USD', balance: 5000 }),
        expect.objectContaining({ name: 'Savings' }),
      ])
      const after = await tx.getOptional<{ created_at: string }>(
        'SELECT created_at FROM wallets WHERE id = ?',
        [id],
      )
      expect(after?.created_at).toBe(before?.created_at)
    })

    it('lets a wallet keep its own name, also in another case', async () => {
      const id = await saveWallet(wallet('Cash'))
      await saveWallet({ ...wallet('Cash', { openingBalance: 700 }), id })
      await saveWallet({ ...wallet('CASH'), id })
      expect(await readWallets()).toEqual([expect.objectContaining({ name: 'CASH', balance: 0 })])
    })

    it('refuses the name of another wallet', async () => {
      await saveWallet(wallet('Cash'))
      const id = await saveWallet(wallet('Card'))
      await expect(saveWallet({ ...wallet('cash'), id })).rejects.toThrow(IntegrityError)
      expect(await names()).toEqual(['Cash', 'Card'])
    })
  })

  describe('moving', () => {
    it('swaps a wallet with the one above or below it', async () => {
      const [, card] = await three()
      await moveWallet(card!, 'up')
      expect(await names()).toEqual(['Card', 'Cash', 'Savings'])
      await moveWallet(card!, 'down')
      await moveWallet(card!, 'down')
      expect(await names()).toEqual(['Cash', 'Savings', 'Card'])
    })

    it('does nothing at the ends', async () => {
      const [cash, , savings] = await three()
      await moveWallet(cash!, 'up')
      await moveWallet(savings!, 'down')
      expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
    })

    it('swaps past an archived wallet and leaves it in its place', async () => {
      const [cash, card, savings] = await three()
      await tx.execute('UPDATE wallets SET archived = 1 WHERE id = ?', [card])
      await moveWallet(savings!, 'up')
      expect(await names()).toEqual(['Savings', 'Card', 'Cash'])
      await moveWallet(cash!, 'up')
      expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
    })

    it('does nothing when the only neighbours are archived', async () => {
      const [cash] = await three()
      await tx.execute('UPDATE wallets SET archived = 1 WHERE id <> ?', [cash])
      await moveWallet(cash!, 'down')
      expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
    })

    it('puts a new wallet last after moves', async () => {
      const [cash] = await three()
      await moveWallet(cash!, 'down')
      await saveWallet(wallet('Jar'))
      expect(await names()).toEqual(['Card', 'Cash', 'Savings', 'Jar'])
    })

    it('refuses a wallet that is not there', async () => {
      await expect(moveWallet('gone', 'up')).rejects.toThrow(IntegrityError)
    })

    it('refuses an archived wallet and leaves the order as it was', async () => {
      const [, card] = await three()
      await archiveWallet(card!)
      await expect(moveWallet(card!, 'up')).rejects.toThrow(IntegrityError)
      await expect(moveWallet(card!, 'down')).rejects.toThrow(IntegrityError)
      expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
    })
  })
})

const archivedNames = async () => {
  const rows = await readWallets()
  return rows.filter((row) => row.archived).map((row) => row.name)
}

describe('archiving', () => {
  it('archives a wallet with no money and keeps it in the list for the page to fold', async () => {
    const [, card] = await three()
    await archiveWallet(card!)
    expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
    expect(await archivedNames()).toEqual(['Card'])
  })

  it.each([100, -100])(
    'refuses to archive a wallet with a balance of %i, with the reason',
    async (openingBalance) => {
      const id = await saveWallet(wallet('Cash', { openingBalance }))
      const failure = archiveWallet(id)
      await expect(failure).rejects.toThrow(IntegrityError)
      await expect(failure).rejects.toThrow('balance must be zero')
      expect(await archivedNames()).toEqual([])
    },
  )

  it('works out the balance with the transactions before archiving', async () => {
    const id = await saveWallet(wallet('Cash', { openingBalance: 500 }))
    await addTransaction(id, -500)
    await archiveWallet(id)
    expect(await archivedNames()).toEqual(['Cash'])

    const other = await saveWallet(wallet('Card'))
    await addTransaction(other, -100)
    await expect(archiveWallet(other)).rejects.toThrow('balance must be zero')
  })

  it('refuses a wallet that is not there', async () => {
    await expect(archiveWallet('gone')).rejects.toThrow(IntegrityError)
    await expect(unarchiveWallet('gone')).rejects.toThrow(IntegrityError)
  })

  it('brings a wallet back to its old place, also after others were moved around it', async () => {
    const [, card, savings] = await three()
    await archiveWallet(card!)
    await moveWallet(savings!, 'up')
    await saveWallet(wallet('Jar'))
    await unarchiveWallet(card!)
    expect(await archivedNames()).toEqual([])
    expect(await names()).toEqual(['Savings', 'Card', 'Cash', 'Jar'])
  })

  it('refuses to change an archived wallet until it is brought back', async () => {
    const id = await saveWallet(wallet('Cash'))
    await archiveWallet(id)
    const failure = saveWallet({ ...wallet('Cash', { openingBalance: 5 }), id })
    await expect(failure).rejects.toThrow(IntegrityError)
    await expect(failure).rejects.not.toBeInstanceOf(NameTakenError)
    expect(await readWallets()).toEqual([expect.objectContaining({ balance: 0 })])

    await unarchiveWallet(id)
    await expect(saveWallet({ ...wallet('Cash', { openingBalance: 5 }), id })).resolves.toBe(id)
  })

  it('reports a used name as its own kind of refusal', async () => {
    await saveWallet(wallet('Cash'))
    await expect(saveWallet(wallet('cash'))).rejects.toBeInstanceOf(NameTakenError)
    await expect(saveWallet(wallet('cash'))).rejects.toThrow(
      'Another wallet already has this name.',
    )
  })
})

const rowOf = (id: string) =>
  tx.getOptional<Record<string, unknown>>('SELECT * FROM wallets WHERE id = ?', [id])

describe('deleting and undoing', () => {
  it('removes the wallet at once', async () => {
    const [, card] = await three()
    await deleteWallet(card!)
    expect(await names()).toEqual(['Cash', 'Savings'])
  })

  it('refuses a wallet that is not there', async () => {
    await expect(deleteWallet('gone')).rejects.toThrow(IntegrityError)
  })

  it('refuses a wallet with transactions, and keeps it', async () => {
    const [, card] = await three()
    await addTransaction(card!, -100)
    await expect(deleteWallet(card!)).rejects.toThrow('has transactions')
    expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
  })

  it('puts the same row back, with its id, position and times', async () => {
    const [, card] = await three()
    await tx.execute(
      "UPDATE wallets SET created_at = '2026-01-01T00:00:00.000Z', updated_at = '2026-02-02T00:00:00.000Z' WHERE id = ?",
      [card],
    )
    const before = await rowOf(card!)
    const deleted = await deleteWallet(card!)
    await restoreWallet(deleted)
    expect(await rowOf(card!)).toEqual(before)
    expect(await names()).toEqual(['Cash', 'Card', 'Savings'])
  })

  it('refuses to put it back when another wallet has taken the name', async () => {
    const [, card] = await three()
    const deleted = await deleteWallet(card!)
    await saveWallet(wallet('CARD'))
    const failure = restoreWallet(deleted)
    await expect(failure).rejects.toBeInstanceOf(NameTakenError)
    await expect(failure).rejects.toThrow('Another wallet already has this name.')
    expect(await names()).toEqual(['Cash', 'Savings', 'CARD'])
  })

  it('makes room when a wallet has taken its place at the end', async () => {
    const ids = await three()
    const deleted = await deleteWallet(ids[2]!)
    await saveWallet(wallet('Jar'))
    await restoreWallet(deleted)
    expect(await names()).toEqual(['Cash', 'Card', 'Savings', 'Jar'])
  })
})

const usedCurrencies = async () => {
  const { sql, parameters } = usedCurrenciesQuery.compile()
  const rows = await tx.getAll<{ currency: string }>(sql, [...parameters])
  return rows.map((row) => row.currency).toSorted((a, b) => a.localeCompare(b))
}

describe('currencies in use', () => {
  it('names each currency of a wallet once', async () => {
    await saveWallet(wallet('Cash'))
    await saveWallet(wallet('Card'))
    await saveWallet(wallet('Dollars', { currency: 'USD' }))
    expect(await usedCurrencies()).toEqual(['TMT', 'USD'])
  })

  it('includes a currency that only archived wallets hold', async () => {
    await saveWallet(wallet('Cash'))
    await saveWallet(wallet('Dollars', { currency: 'USD' }))
    await tx.execute("UPDATE wallets SET archived = 1 WHERE name = 'Dollars'")
    expect(await usedCurrencies()).toEqual(['TMT', 'USD'])
  })
})

const balances = async () => {
  const rows = await readWallets()
  return rows.map(({ balance }) => balance)
}
const transactions = () => tx.getAll<Record<string, unknown>>('SELECT * FROM transactions')

describe('counting a wallet', () => {
  const date = '2026-12-23'

  beforeEach(async () => {
    await tx.execute("INSERT INTO data_settings (id, value) VALUES ('main_currency', 'TMT')")
    await tx.execute(
      "INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES ('correction', 'Correction', NULL, NULL, 'coins', 'slate', 0, 'now', 'now')",
    )
  })

  it.each([
    ['less', 40_000, -1250],
    ['more', 42_000, 750],
    ['less than nothing', -500, -41_750],
  ])('records the difference when the wallet holds %s', async (_, counted, difference) => {
    const cash = await saveWallet(wallet('Cash', { openingBalance: 41_500 }))
    await saveWallet(wallet('Card', { openingBalance: 300 }))
    await addTransaction(cash, -250)

    const correction = await countWallet({ walletId: cash, counted, date })

    expect(await transactions()).toContainEqual(correction)
    expect(correction).toMatchObject({
      date,
      wallet_id: cash,
      amount: difference,
      rate: 1,
      category_id: 'correction',
      to_finish: 0,
      note: '',
    })
    expect(await balances()).toEqual([counted, 300])
  })

  it('records nothing when the two agree, so nothing when it is counted again', async () => {
    const cash = await saveWallet(wallet('Cash', { openingBalance: 41_250 }))
    expect(await countWallet({ walletId: cash, counted: 41_250, date })).toBeUndefined()
    expect(await transactions()).toEqual([])

    await countWallet({ walletId: cash, counted: 40_000, date })
    expect(await countWallet({ walletId: cash, counted: 40_000, date })).toBeUndefined()
    expect(await transactions()).toHaveLength(1)
  })

  it('stores the rate valid on the date, and is refused without one', async () => {
    const dollars = await saveWallet(wallet('Dollars', { currency: 'USD' }))
    const count = countWallet({ walletId: dollars, counted: 500, date })
    await expect(count).rejects.toThrow(IntegrityError)
    await expect(count).rejects.toThrow('No USD rate on 23 Dec')
    expect(await transactions()).toEqual([])

    for (const [rate, start] of [
      [19.5, '2026-12-20'],
      [20, '2026-12-24'],
    ]) {
      await tx.execute(
        "INSERT INTO rates (id, currency, rate, start_date, created_at, updated_at) VALUES (?, 'USD', ?, ?, 'now', 'now')",
        [crypto.randomUUID(), rate, start],
      )
    }
    expect(await countWallet({ walletId: dollars, counted: 500, date })).toMatchObject({
      amount: 500,
      rate: 19.5,
    })
  })

  it('is refused for an archived wallet', async () => {
    const cash = await saveWallet(wallet('Cash'))
    await archiveWallet(cash)
    const count = countWallet({ walletId: cash, counted: 500, date })
    await expect(count).rejects.toThrow(IntegrityError)
    await expect(count).rejects.toThrow('“Cash” is archived. Bring it back to use it.')
    expect(await transactions()).toEqual([])
  })

  it('goes back to the old balance when the correction is deleted, which can be undone', async () => {
    const cash = await saveWallet(wallet('Cash', { openingBalance: 1000 }))
    const correction = await countWallet({ walletId: cash, counted: 1500, date })

    const deleted = await deleteMany([correction!.id])
    expect(await balances()).toEqual([1000])
    await restoreMany(deleted)
    expect(await balances()).toEqual([1500])
    expect(await transactions()).toEqual([correction])
  })
  it('has an undo, which is refused once the correction got its category', async () => {
    await tx.execute(
      "INSERT INTO categories (id, name, kind, parent_id, icon, color, archived, created_at, updated_at) VALUES ('taxi', 'Taxi', 'expense', NULL, 'car', 'blue', 0, 'now', 'now')",
    )
    const cash = await saveWallet(wallet('Cash', { openingBalance: 1000 }))
    const count = async () => (await countWallet({ walletId: cash, counted: 400, date }))!

    await undoAdd(await count())
    expect(await balances()).toEqual([1000])

    const correction = await count()
    await changeTransaction(correction.id, { categoryId: 'taxi' })
    await expect(undoAdd(correction)).rejects.toThrow('The transaction has changed since.')
    expect(await balances()).toEqual([400])
  })
})

const usesOf = (id: string) => {
  const { sql, parameters } = walletUsesQuery(id).compile()
  return tx.getAll(sql, [...parameters])
}

describe('the uses of one wallet', () => {
  it('tells its transactions from those of other wallets', async () => {
    const [cash, card] = await three()
    await addTransaction(card!, -100)

    expect(await usesOf(cash!)).toEqual([{ hasTransactions: 0, inHeader: 0 }])
    expect(await usesOf(card!)).toEqual([{ hasTransactions: 1, inHeader: 0 }])
  })

  it.each([
    [
      'a stored receipt',
      (id: string) =>
        tx.execute("INSERT INTO receipts (id, wallet_id) VALUES ('receipt', ?)", [id]),
    ],
    [
      'the open one',
      (id: string) =>
        tx.execute("INSERT INTO settings (id, value) VALUES ('open-receipt', ?)", [
          JSON.stringify({ walletId: id }),
        ]),
    ],
  ])('tells the header of %s', async (_, name) => {
    const [cash, card] = await three()
    await name(card!)

    expect(await usesOf(cash!)).toEqual([{ hasTransactions: 0, inHeader: 0 }])
    expect(await usesOf(card!)).toEqual([{ hasTransactions: 0, inHeader: 1 }])
  })
})
