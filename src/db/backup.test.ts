import { beforeEach, describe, expect, it, vi } from 'vitest'
import { debtCategory } from '@/shared/category/built-in-categories'
import {
  backupColumns,
  backupFolderQuery,
  holdsNoData,
  lastAutomaticBackupQuery,
  lastBackupQuery,
  takeBackupData,
  noteChange,
  onDataChange,
  readAutomaticBackupState,
  readLastBackup,
  reminderDaysQuery,
  reminderQuery,
  restoreBackup,
  saveBackupFolder,
  saveLastAutomaticBackup,
  saveLastBackup,
  saveReminderDays,
  watchForChanges,
} from './backup'
import { powerSync } from './database'
import { setMainCurrency } from './data-settings'
import { debtBalancesQuery } from './debts'
import { addItem } from './items'
import { migrations, runMigrations, type Migration, type WriteTx } from './migrations'
import { addPerson } from './people'
import { addProduct } from './products'
import { saveRate } from './rates'
import { addReceiptLine, startReceipt } from './receipts'
import { metaQuery, saveSetting, settingQuery } from './settings'
import { addShop } from './shops'
import { addTag } from './tags'
import { testDb } from './test-db'
import { addTransaction, type TransactionDraft } from './transactions'
import { addTransfer } from './transfers'
import { addEvent } from './events'
import { addUnit } from './units'
import { saveWallet, walletsQuery } from './wallets'

vi.mock('./database', async () => {
  const { databaseMock } = await import('./test-db')
  return databaseMock()
})
const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))

let tx: WriteTx

beforeEach(async () => {
  build.isDesktopApp = false
  tx = testDb()
  await runMigrations(tx)
})

async function read(query: { compile(): { sql: string; parameters: readonly unknown[] } }) {
  const { sql, parameters } = query.compile()
  return tx.getAll(sql, [...parameters])
}

const cash = { name: 'Cash', currency: 'TMT' as const, openingBalance: 150_025 }

describe('takeBackupData', () => {
  it('holds every row as stored, with money in minor units and empty values kept', async () => {
    await setMainCurrency('TMT')
    const id = await saveWallet(cash)

    const { tables } = await takeBackupData()

    expect(tables.wallets).toEqual([
      {
        id,
        name: 'Cash',
        currency: 'TMT',
        opening_balance: 150_025,
        position: expect.any(Number) as number,
        archived: 0,
        created_at: expect.any(String) as string,
        updated_at: expect.any(String) as string,
      },
    ])
    expect(tables.data_settings).toEqual([{ id: 'main_currency', value: 'TMT' }])
    expect(tables.categories).toContainEqual(
      expect.objectContaining({ id: 'transfer', kind: null, parent_id: null }),
    )
    expect(tables.receipts).toEqual([])
  })

  it('holds no device setting and nothing about this database but its version', async () => {
    await saveSetting('theme', 'dark')

    const { databaseVersion, tables } = await takeBackupData()

    expect(databaseVersion).toBe(migrations.at(-1)!.version)
    expect(Object.keys(tables)).not.toContain('settings')
    expect(Object.keys(tables)).not.toContain('app_meta')
    expect(JSON.stringify(tables)).not.toContain('dark')
  })

  it('is one moment of the data, without a write that arrives while the tables are read', async () => {
    const reading = takeBackupData()
    const writing = saveWallet(cash)
    const [{ tables }] = await Promise.all([reading, writing])

    expect(tables.wallets).toEqual([])
  })
})

describe('the change since the last backup, around a backup', () => {
  it('is told of by the reading that turns it off, and can be noted again', async () => {
    await noteChange()

    expect(await takeBackupData()).toHaveProperty('wasChanged', true)
    expect(await takeBackupData()).toHaveProperty('wasChanged', false)

    await noteChange()
    expect(await takeBackupData()).toHaveProperty('wasChanged', true)
  })
})

describe('saveLastBackup', () => {
  it('keeps the time of the last backup', async () => {
    await saveLastBackup('2026-12-13T08:00:00.000Z')
    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await read(lastBackupQuery)).toEqual([{ value: '2026-12-20T18:04:11.482Z' }])
  })
})

describe('readLastBackup', () => {
  it('gives the time of the last backup, or nothing before the first', async () => {
    expect(await readLastBackup()).toBeUndefined()

    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await readLastBackup()).toBe('2026-12-20T18:04:11.482Z')
  })
})

describe('reminderQuery', () => {
  it('gives what the reminder is worked out from in one row, so none is read before another', async () => {
    await tx.execute("UPDATE app_meta SET value = 'first day' WHERE id = 'created_at'")
    expect(await read(reminderQuery)).toEqual([
      { days: null, changed: null, lastBackupAt: null, createdAt: 'first day', holdsData: 0 },
    ])

    await saveReminderDays('off')
    await saveSetting('changed-since-backup', '1')
    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await read(reminderQuery)).toEqual([
      {
        days: 'off',
        changed: '1',
        lastBackupAt: '2026-12-20T18:04:11.482Z',
        createdAt: 'first day',
        holdsData: 0,
      },
    ])
  })

  it.each([
    ['a wallet', () => saveWallet(cash)],
    [
      'a transaction and no wallet',
      () => tx.execute("INSERT INTO transactions (id, amount) VALUES ('lone', -100)"),
    ],
  ])('says that the app holds data with %s, as the safety copy does', async (_, enter) => {
    await enter()
    expect(await read(reminderQuery)).toMatchObject([{ holdsData: 1 }])
    expect(await holdsNoData()).toBe(false)
  })
})

async function enterData() {
  await setMainCurrency('TMT')
  await saveRate({ currency: 'USD', rate: 19.5, startDate: '2026-01-01' })
  const nagt = await saveWallet({ name: 'Nagt pul', currency: 'TMT', openingBalance: 150_025 })
  const dollars = await saveWallet({ name: 'Доллары', currency: 'USD', openingBalance: 40_000 })
  const potato = await addItem('potato')
  const powder = await addItem('powder')
  const pack = await addUnit('pack')
  const persil = await addProduct({
    name: 'Persil 3kg',
    itemId: powder.id,
    unitId: pack.id,
    sizeQuantity: 3000,
    sizeUnitId: 'kg',
  })
  const wife = await addPerson('wife')
  const merdan = await addPerson('Merdan')
  const home = await addTag('home-ag')
  const bazaar = await addShop('Teke bazary')
  const ramadan = await addEvent('Ramadan 2026')

  const line: TransactionDraft = {
    date: '2026-12-10',
    walletId: nagt,
    amount: 1164,
    categoryId: 'commission',
    itemId: potato.id,
    personIds: [wife.id],
    eventId: ramadan.id,
    shopId: bazaar.id,
    tagIds: [home.id],
    note: 'at the door, "paid"',
    toFinish: true,
    quantity: 1500,
    unitId: 'kg',
    periodStart: '2026-10',
    periodEnd: '2026-12',
  }
  await addTransaction(line)
  await addTransaction({
    ...line,
    amount: 9750,
    walletId: nagt,
    itemId: powder.id,
    productId: persil.id,
    quantity: 2000,
    unitId: pack.id,
    sizeQuantity: 3000,
    sizeUnitId: 'kg',
    priceBeforeDiscount: 10_000,
    originalAmount: 500,
    originalCurrency: 'USD',
  })
  await addTransfer({
    date: '2026-12-11',
    fromWalletId: dollars,
    toWalletId: nagt,
    amountOut: 10_000,
    amountIn: 195_000,
    fee: 150,
    tagIds: [home.id],
    note: '',
  })
  const debt: TransactionDraft = {
    date: '2026-12-10',
    walletId: nagt,
    amount: 0,
    categoryId: debtCategory.id,
    itemId: null,
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: [],
    note: 'lent',
    toFinish: false,
  }
  await addTransaction({ ...debt, amount: 5000, direction: 'out', personIds: [merdan.id] })
  await addTransaction({
    ...debt,
    amount: 1200,
    direction: 'in',
    walletId: dollars,
    personIds: [wife.id],
  })
  await startReceipt({
    date: '2026-12-12',
    walletId: nagt,
    shopId: bazaar.id,
    eventId: ramadan.id,
    personIds: [wife.id],
    tagIds: [home.id],
    note: 'weekly',
    printedTotal: 3000,
  })
  await addReceiptLine({ ...line, date: '2026-12-12' })
  await addReceiptLine({ ...line, date: '2026-12-12', amount: 1800 })
}

async function backUp(createdAt = '2026-12-20T18:04:11.482Z') {
  const data = await takeBackupData()
  const text = JSON.stringify({ ...data, createdAt })
  return JSON.parse(text) as typeof data & { createdAt: string }
}

// Sorted, as the order of the rows depends on how they got there.
async function everyRow() {
  const { tables } = await takeBackupData()
  return Object.fromEntries(
    Object.entries(tables).map(([name, rows]) => [
      name,
      rows.toSorted((a, b) => String(a.id).localeCompare(String(b.id))),
    ]),
  )
}

async function newDatabase() {
  tx = testDb()
  await runMigrations(tx)
}

const readOne = async (query: Parameters<typeof read>[0]) => {
  const rows = (await read(query)) as { value: string }[]
  return rows[0]?.value
}
const version = () => readOne(metaQuery('schema_version'))
const setting = (key: string) => readOne(settingQuery(key))

const last = migrations.at(-1)!.version

/** A later migration that leaves its number on every wallet's name. */
const mark = (number: number): Migration => ({
  version: number,
  up: async (write) => {
    await write.execute(`UPDATE wallets SET name = name || ' v${number}'`)
  },
})

const dataAndSettings = async () => ({
  rows: await everyRow(),
  version: await version(),
  lastBackup: await setting('last-backup-at'),
  wallet: await setting('add-pane-wallet'),
})

describe('restoreBackup', () => {
  it('gives an empty app the same rows in every table, and the same balances and debts', async () => {
    await enterData()
    const file = await backUp()
    const rows = await everyRow()
    const balances = await read(walletsQuery)
    const debts = await read(debtBalancesQuery)
    for (const [name, table] of Object.entries(rows)) {
      expect(table, name).not.toEqual([])
    }
    expect(debts).toHaveLength(2)

    await newDatabase()
    await restoreBackup(file)

    expect(await everyRow()).toEqual(rows)
    expect(await read(walletsQuery)).toEqual(balances)
    expect(await read(debtBalancesQuery)).toEqual(debts)
    expect(await version()).toBe(String(last))
  })

  it('leaves nothing of the data that was there', async () => {
    await saveWallet(cash)
    const file = await backUp()
    const rows = await everyRow()

    await newDatabase()
    await enterData()
    await restoreBackup(file)

    expect(await everyRow()).toEqual(rows)
  })

  it('reads a table that the file lacks as no rows, and a column that it lacks as empty', async () => {
    await enterData()

    await restoreBackup({
      databaseVersion: migrations.at(-1)!.version,
      createdAt: '2026-12-20T18:04:11.482Z',
      tables: { wallets: [{ id: 'cash', name: 'Cash', currency: 'TMT' }] },
    })

    const { wallets, ...others } = await everyRow()
    expect(wallets).toEqual([
      {
        id: 'cash',
        name: 'Cash',
        currency: 'TMT',
        opening_balance: null,
        position: null,
        archived: null,
        created_at: null,
        updated_at: null,
      },
    ])
    expect(Object.values(others).flat()).toEqual([])
  })

  it('holds that a rate was typed, and reads a file without it as not typed', async () => {
    await setMainCurrency('TMT')
    const dollars = await saveWallet({ name: 'Dollars', currency: 'USD', openingBalance: 0 })
    await addTransaction({
      date: '2026-12-10',
      walletId: dollars,
      amount: 500,
      rate: 19.5,
      categoryId: null,
      itemId: null,
      personIds: [],
      eventId: null,
      shopId: null,
      tagIds: [],
      note: '',
      toFinish: false,
    })
    const file = await backUp()

    await newDatabase()
    await restoreBackup(file)
    expect(await everyRow()).toMatchObject({ transactions: [{ rate_typed: 1 }] })

    delete file.tables.transactions![0]!.rate_typed
    await restoreBackup(file)
    expect(await everyRow()).toMatchObject({ transactions: [{ rate_typed: null }] })
  })

  const later = [...migrations, mark(last + 1), mark(last + 2)]

  it('runs the later migrations over a file of a lower version, and none it has had', async () => {
    await saveWallet(cash)
    const file = { ...(await backUp()), databaseVersion: last + 1 }

    await newDatabase()
    await restoreBackup(file, later)

    expect(await read(walletsQuery)).toMatchObject([{ name: `Cash v${last + 2}` }])
    expect(await version()).toBe(String(last + 2))
  })

  it.each([
    [
      'a row cannot be inserted',
      (file: Awaited<ReturnType<typeof backUp>>) =>
        restoreBackup({
          ...file,
          tables: { ...file.tables, receipt_tags: [{ id: 'twice' }, { id: 'twice' }] },
        }),
    ],
    [
      'a later migration fails',
      (file: Awaited<ReturnType<typeof backUp>>) =>
        restoreBackup(file, [
          ...migrations,
          mark(last + 1),
          { version: last + 2, up: () => Promise.reject(new Error('broke')) },
        ]),
    ],
  ])('leaves everything as it was when %s', async (_, restore) => {
    await saveWallet(cash)
    const file = await backUp()
    await newDatabase()
    await enterData()
    await saveSetting('add-pane-wallet', 'cash')
    const was = await dataAndSettings()

    await expect(restore(file)).rejects.toThrow()

    expect(await dataAndSettings()).toEqual(was)
  })

  it('keeps the settings of this device, and takes the time of the file for the last backup', async () => {
    await saveWallet(cash)
    const file = await backUp('2026-12-13T08:00:00.000Z')
    await newDatabase()
    await tx.execute("UPDATE app_meta SET value = 'first day' WHERE id = 'created_at'")
    await saveSetting('theme', 'dark')
    await saveSetting('add-pane-date', '2026-12-01')
    await saveReminderDays('14')
    await saveBackupFolder('/Volumes/Disk/Backups')
    await saveLastBackup('2026-12-20T18:04:11.482Z')
    await saveSetting('changed-since-backup', '1')

    await restoreBackup(file)

    expect(await setting('theme')).toBe('dark')
    expect(await setting('add-pane-date')).toBe('2026-12-01')
    expect(await read(reminderDaysQuery)).toEqual([{ value: '14' }])
    expect(await read(backupFolderQuery)).toEqual([{ value: '/Volumes/Disk/Backups' }])
    expect(await setting('last-backup-at')).toBe('2026-12-13T08:00:00.000Z')
    expect(await setting('changed-since-backup')).toBe('0')
    expect(await read(metaQuery('created_at'))).toEqual([{ value: 'first day' }])
  })

  it('forgets what the add pane and the list remember of rows that may be gone', async () => {
    const file = await backUp()
    await enterData()
    await saveSetting('add-pane-wallet', 'gone')
    await saveSetting('list-wallet', 'gone')
    await saveSetting('quick-line-text', '$gone 20')
    await startReceipt({
      date: '2026-12-12',
      walletId: 'gone',
      shopId: null,
      eventId: null,
      personIds: [],
      tagIds: [],
      note: '',
      printedTotal: null,
    })

    await restoreBackup(file)

    expect(await setting('add-pane-wallet')).toBeUndefined()
    expect(await setting('list-wallet')).toBeUndefined()
    expect(await setting('quick-line-text')).toBeUndefined()
    expect(await setting('open-receipt')).toBeUndefined()
  })
})

describe('holdsNoData', () => {
  it('is so for a new database, with its categories and units', async () => {
    expect(await holdsNoData()).toBe(true)
  })

  it('is not so once there is a wallet', async () => {
    await saveWallet(cash)
    expect(await holdsNoData()).toBe(false)
  })

  it('is not so with a transaction and no wallet', async () => {
    await tx.execute("INSERT INTO transactions (id, amount) VALUES ('lone', -100)")
    expect(await holdsNoData()).toBe(false)
  })
})

// An empty write waits behind the others, the watcher's own among them.
const settled = () => powerSync.writeTransaction(async () => {})

const changed = async () => {
  await settled()
  return setting('changed-since-backup')
}

const write = (sql: string) => powerSync.writeTransaction((write) => write.execute(sql))

describe('watchForChanges', () => {
  beforeEach(() => {
    watchForChanges()
  })

  it.each(Object.keys(backupColumns))('notes a change to %s', async (table) => {
    await write(`INSERT INTO ${table} (id) VALUES ('new')`)

    expect(await changed()).toBe('1')
  })

  it('notes a change made with the functions of the app, a removed row too', async () => {
    const id = await saveWallet(cash)
    expect(await changed()).toBe('1')
    await takeBackupData()
    expect(await changed()).toBe('0')

    await write(`DELETE FROM wallets WHERE id = '${id}'`)

    expect(await changed()).toBe('1')
  })

  it('takes no note of a restore, though it writes every table', async () => {
    await enterData()
    const file = await backUp()
    await saveSetting('changed-since-backup', '1')

    await restoreBackup(file)

    expect(await changed()).toBe('0')
  })

  it('takes no note of the data that the app starts with', async () => {
    tx = testDb()
    watchForChanges()

    await powerSync.writeTransaction((write) => runMigrations(write))

    expect(await changed()).toBeUndefined()
  })

  it('takes no note of a device setting', async () => {
    await saveSetting('theme', 'dark')

    expect(await changed()).toBeUndefined()
  })
})

describe('a change made while a backup is taken', () => {
  it('is still noted after the backup is saved, since it is not in the file', async () => {
    watchForChanges()

    const [{ tables }] = await Promise.all([takeBackupData(), saveWallet(cash)])
    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(tables.wallets).toEqual([])
    expect(await changed()).toBe('1')
  })
})

const marks = async () => {
  await settled()
  return {
    changed: await setting('changed-since-backup'),
    automatic: await setting('changed-since-automatic-backup'),
  }
}

async function readForAutomaticBackup() {
  await saveWallet(cash)
  await settled()
  await takeBackupData('automatic')
}

const saveAutomaticTime = () => saveLastAutomaticBackup('2026-12-20T18:04:11.482Z')

describe('the marks and the time of the automatic backup', () => {
  beforeEach(() => {
    build.isDesktopApp = true
    watchForChanges()
  })

  it('are turned on by a change, and the automatic one only in the desktop app', async () => {
    await saveWallet(cash)
    expect(await marks()).toEqual({ changed: '1', automatic: '1' })

    build.isDesktopApp = false
    await newDatabase()
    watchForChanges()
    await saveWallet(cash)
    expect(await marks()).toEqual({ changed: '1', automatic: undefined })
  })

  it('keep the automatic one on after a manual backup', async () => {
    await saveWallet(cash)
    await settled()
    await takeBackupData()
    await saveLastBackup('2026-12-20T18:04:11.482Z')

    expect(await marks()).toEqual({ changed: '0', automatic: '1' })
  })

  it('are both on until the time of the automatic backup is saved', async () => {
    await readForAutomaticBackup()
    expect(await marks()).toEqual({ changed: '1', automatic: 'writing' })
    expect(await readAutomaticBackupState()).toHaveProperty('changed', true)

    await saveAutomaticTime()

    expect(await marks()).toEqual({ changed: '0', automatic: '0' })
  })

  it('stay on when a change arrives before that', async () => {
    await readForAutomaticBackup()
    await saveWallet({ ...cash, name: 'Card' })
    await settled()

    await saveAutomaticTime()

    expect(await marks()).toEqual({ changed: '1', automatic: '1' })
  })

  it('stay as a restore leaves them, when it arrives before that', async () => {
    const file = await backUp()
    await readForAutomaticBackup()
    await restoreBackup(file)

    await saveAutomaticTime()

    expect(await marks()).toEqual({ changed: '0', automatic: '1' })
  })

  it.each([
    ['on in the desktop app', true, '1'],
    ['alone in the web app', false, undefined],
  ])('leave a restore to turn the automatic one %s', async (_, isDesktopApp, automatic) => {
    await saveWallet(cash)
    const file = await backUp()
    await newDatabase()
    build.isDesktopApp = isDesktopApp

    await restoreBackup(file)

    expect(await marks()).toEqual({ changed: '0', automatic })
  })

  it('save the time of an automatic backup as the last backup too', async () => {
    expect(await read(lastAutomaticBackupQuery)).toEqual([])

    await saveLastAutomaticBackup('2026-12-20T18:04:11.482Z')
    await saveLastBackup('2026-12-21T08:00:00.000Z')

    expect(await read(lastAutomaticBackupQuery)).toEqual([{ value: '2026-12-20T18:04:11.482Z' }])
    expect(await read(lastBackupQuery)).toEqual([{ value: '2026-12-21T08:00:00.000Z' }])

    await saveLastAutomaticBackup('2026-12-22T08:00:00.000Z')
    expect(await read(lastBackupQuery)).toEqual([{ value: '2026-12-22T08:00:00.000Z' }])
  })

  it('are read with the chosen folder and whether the app holds data', async () => {
    expect(await readAutomaticBackupState()).toEqual({
      changed: true,
      lastAutomaticBackupAt: undefined,
      chosenFolder: undefined,
      holdsData: false,
    })

    await saveWallet(cash)
    await settled()
    await takeBackupData('automatic')
    await saveLastAutomaticBackup('2026-12-20T18:04:11.482Z')
    await saveBackupFolder('/Volumes/Disk/Backups')

    expect(await readAutomaticBackupState()).toEqual({
      changed: false,
      lastAutomaticBackupAt: '2026-12-20T18:04:11.482Z',
      chosenFolder: '/Volumes/Disk/Backups',
      holdsData: true,
    })
  })
})

describe('onDataChange', () => {
  it('tells of a change and of a restore, and not of a device setting, until it is stopped', async () => {
    await saveWallet(cash)
    const file = await backUp()
    const told = vi.fn()
    const stop = onDataChange(told)

    await saveSetting('theme', 'dark')
    expect(told).not.toHaveBeenCalled()

    await saveWallet({ ...cash, name: 'Card' })
    expect(told).toHaveBeenCalledTimes(1)

    await restoreBackup(file)
    expect(told).toHaveBeenCalledTimes(2)

    stop()
    await saveWallet({ ...cash, name: 'Card' })
    expect(told).toHaveBeenCalledTimes(2)
  })
})
