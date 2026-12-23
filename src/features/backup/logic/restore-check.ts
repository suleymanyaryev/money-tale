import { currencies, mainCurrencyKey, type CurrencyCode } from '@/shared/money/currencies'

interface BackupSummary {
  /** An ISO time. */
  madeAt: string
  transactions: number
  /** Without the archived ones. */
  wallets: { id: string; name: string; balance: number; currency: CurrencyCode }[]
  lastTransaction: string | null
}

type Refusal = 'not-backup' | 'damaged' | 'newer'

export type RestoreCheck = { ok: true; summary: BackupSummary } | { ok: false; refusal: Refusal }

type Row = Record<string, unknown>

/** What a good file holds. It may lack a table or a column of the app's. */
export interface Backup {
  databaseVersion: number
  createdAt: string
  tables: Record<string, Row[]>
}

export type CheckedBackup =
  { ok: true; summary: BackupSummary; backup: Backup } | { ok: false; refusal: Refusal }

/** What the app can take in: its database version, and the type of every column of its tables. */
interface App {
  databaseVersion: number
  columns: Record<string, Record<string, string>>
}

export function checkBackup(text: string, app: App): CheckedBackup {
  const file = readJson(text)
  if (!isObject(file) || file.format !== 'money-tale-backup') {
    return refuse('not-backup')
  }

  const { databaseVersion, createdAt, tables } = file
  if (!isDatabaseVersion(databaseVersion) || !isTime(createdAt) || !isObject(tables)) {
    return refuse('damaged')
  }
  if (databaseVersion > app.databaseVersion) {
    return refuse('newer')
  }
  const refusal = checkTables(tables, app.columns)
  if (refusal) {
    return refuse(refusal)
  }

  const backup = { databaseVersion, createdAt, tables: tables as Backup['tables'] }
  return { ok: true, summary: summarize(backup), backup }
}

const refuse = (refusal: Refusal): CheckedBackup => ({ ok: false, refusal })

function readJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const isObject = (value: unknown): value is Row =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isWhole = (value: unknown): value is number => Number.isSafeInteger(value)

// Every app that made a backup had run at least the first migration.
const isDatabaseVersion = (value: unknown): value is number => isWhole(value) && value >= 1

const isTime = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))

const isOfType: Record<string, (value: unknown) => boolean> = {
  TEXT: (value) => typeof value === 'string',
  INTEGER: isWhole,
  REAL: Number.isFinite,
}

/** A new table or column needs no new database version, so an unknown one tells of a newer app. */
function checkTables(tables: Row, columns: App['columns']): Refusal | undefined {
  for (const [table, rows] of Object.entries(tables)) {
    if (!Object.hasOwn(columns, table)) {
      return 'newer'
    }
    if (!Array.isArray(rows)) {
      return 'damaged'
    }
    for (const row of rows) {
      const refusal = checkRow(row, columns[table]!)
      if (refusal) {
        return refusal
      }
    }
  }
  return checkCurrencies(tables as Backup['tables'])
}

function checkRow(row: unknown, types: Record<string, string>): Refusal | undefined {
  if (!isObject(row) || typeof row.id !== 'string') {
    return 'damaged'
  }
  for (const [column, value] of Object.entries(row)) {
    if (column === 'id') {
      continue
    }
    if (!Object.hasOwn(types, column)) {
      return 'newer'
    }
    if (value !== null && !isOfType[types[column]!]!(value)) {
      return 'damaged'
    }
  }
}

/** A newer app may know more currencies, with no new table or column, and this one cannot show them. */
function checkCurrencies({
  wallets = [],
  rates = [],
  transactions = [],
  data_settings: settings = [],
}: Backup['tables']): Refusal | undefined {
  const needed = [...wallets, ...rates].map(({ currency }) => currency ?? null)
  if (needed.includes(null)) {
    return 'damaged'
  }
  const rest = [
    ...transactions.map((row) => row.original_currency),
    settings.find(({ id }) => id === mainCurrencyKey)?.value,
  ]
  const known = new Set<unknown>(currencies.map(({ code }) => code))
  const isKnown = [...needed, ...rest].every((code) => code == null || known.has(code))
  return isKnown ? undefined : 'newer'
}

interface WalletRow {
  id: string
  name: string | null
  currency: CurrencyCode
  opening_balance?: number | null
  position?: number | null
  archived?: number | null
}

interface TransactionRow {
  wallet_id?: string | null
  amount?: number | null
  date?: string | null
}

function summarize({ createdAt, tables }: Backup): BackupSummary {
  const wallets = (tables.wallets ?? []) as unknown as WalletRow[]
  const transactions = (tables.transactions ?? []) as TransactionRow[]

  const sums = new Map<string, number>()
  let lastTransaction: string | null = null
  for (const { wallet_id: walletId, amount, date } of transactions) {
    if (walletId) {
      sums.set(walletId, (sums.get(walletId) ?? 0) + (amount ?? 0))
    }
    if (date && (lastTransaction === null || date > lastTransaction)) {
      lastTransaction = date
    }
  }

  return {
    madeAt: createdAt,
    transactions: transactions.length,
    wallets: wallets
      .filter(({ archived }) => archived !== 1)
      .toSorted((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map(({ id, name, currency, opening_balance: opening }) => ({
        id,
        name: name ?? '',
        currency,
        balance: (opening ?? 0) + (sums.get(id) ?? 0),
      })),
    lastTransaction,
  }
}
