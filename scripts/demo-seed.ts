/**
 * Makes a demo backup that is current today, to restore in the app by hand.
 *
 *   pnpm demo:seed [--today YYYY-MM-DD] [output path]
 *
 * It moves the dates of demo/seed.json by whole months, so that its last month becomes this month,
 * and leaves out what would be after today. The result is demo/money-tale-demo.json.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import type { Backup } from '@/shared/backup/backup'

type Tables = Backup['tables']

const dateColumns = new Set([
  'date',
  'start_date',
  'end_date',
  'period_start',
  'period_end',
  'created_at',
  'updated_at',
])
/** A whole value that is a month, a day or a time, such as `2026-10` or `2026-10-05T08:00:00.000Z`. */
const dateLike = /^\d{4}-\d{2}(?:-\d{2}(?:T.*)?)?$/

const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1

/** Moves a month, a day or a time. A day that the new month lacks becomes its last day. */
export function shiftDate(value: string, months: number): string {
  const target = monthNumber(value) + months
  const year = Math.floor(target / 12)
  const month = (target % 12) + 1
  const shiftedMonth = `${year}-${String(month).padStart(2, '0')}`
  if (value.length === 7) {
    return shiftedMonth
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const day = Math.min(Number(value.slice(8, 10)), lastDay)
  return `${shiftedMonth}-${String(day).padStart(2, '0')}${value.slice(10)}`
}

function shiftValue(name: string, value: unknown, months: number, today: string): unknown {
  if (typeof value !== 'string' || !dateLike.test(value)) {
    return value
  }
  const column = name.slice(name.indexOf('.') + 1)
  // Without this, a date column that the schema gains later would keep its old dates unnoticed.
  if (!dateColumns.has(column)) {
    throw new Error(
      `${name} holds the date "${value}", but scripts/demo-seed.ts does not shift that column.`,
    )
  }
  const shifted = shiftDate(value, months)
  const endOfToday = `${today}T23:59:59.999Z`
  return shifted.includes('T') && shifted > endOfToday ? endOfToday : shifted
}

/** The tables of the seed as they would be on `today`, a day such as `2026-12-18`. */
export function shiftSeed(seed: Tables, today: string): Tables {
  const { transactions = [] } = seed
  if (transactions.length === 0) {
    throw new Error('The seed has no transactions.')
  }
  const lastMonth = Math.max(...transactions.map((row) => monthNumber(String(row.date))))
  const months = monthNumber(today) - lastMonth

  const shifted: Tables = Object.fromEntries(
    Object.entries(seed).map(([table, rows]) => [
      table,
      rows.map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([column, value]) => [
            column,
            shiftValue(`${table}.${column}`, value, months, today),
          ]),
        ),
      ),
    ]),
  )
  return cutAfter(shifted, today)
}

function cutAfter(tables: Tables, today: string): Tables {
  const { transactions = [], receipts = [] } = tables
  const isLate = (row: Record<string, unknown>) => String(row.date) > today

  const lateReceipts = new Set(receipts.filter((row) => isLate(row)).map(({ id }) => id))
  const late = transactions.filter((row) => isLate(row) || lateReceipts.has(row.receipt_id))
  const lateIds = new Set(late.map(({ id }) => id))
  const lateTransfers = new Set(late.map((row) => row.transfer_id).filter(Boolean))

  const kept = transactions.filter(
    ({ id, transfer_id: transfer }) => !lateIds.has(id) && !lateTransfers.has(transfer),
  )
  if (kept.length === 0) {
    throw new Error(`The demo data would have no transactions up to ${today}.`)
  }
  const keptIds = new Set(kept.map(({ id }) => id))
  // A receipt exists only while it has lines.
  const keptReceipts = new Set(kept.map((row) => row.receipt_id))

  const isKept: Record<string, (row: Record<string, unknown>) => boolean> = {
    transactions: ({ id }) => keptIds.has(id),
    transaction_people: (row) => keptIds.has(row.transaction_id),
    transaction_tags: (row) => keptIds.has(row.transaction_id),
    receipts: ({ id }) => keptReceipts.has(id),
    receipt_people: (row) => keptReceipts.has(row.receipt_id),
    receipt_tags: (row) => keptReceipts.has(row.receipt_id),
    rates: (row) => String(row.start_date) <= today,
  }
  return Object.fromEntries(
    Object.entries(tables).map(([table, rows]) => [
      table,
      rows.filter((row) => isKept[table]?.(row) ?? true),
    ]),
  )
}

export function isDay(text: string): boolean {
  return (
    /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(text) && shiftDate(text, 0) === text
  )
}

function makeDemo(today: string, output: string) {
  const seedPath = path.join(root, 'demo/seed.json')
  if (!existsSync(seedPath)) {
    throw new Error('demo/seed.json is missing.')
  }
  const { databaseVersion, tables: seed } = JSON.parse(readFileSync(seedPath, 'utf8')) as Backup
  const tables = shiftSeed(seed, today)
  const createdAt = new Date().toISOString()
  // The app takes only a file with this format for a backup.
  const file = { format: 'money-tale-backup', databaseVersion, createdAt, tables }
  writeFileSync(output, `${JSON.stringify(file, undefined, 2)}\n`)
  console.log(`Wrote ${output} with ${tables.transactions!.length} transactions up to ${today}.`)
}

function readArgs() {
  try {
    const { values, positionals } = parseArgs({
      options: { today: { type: 'string' } },
      allowPositionals: true,
    })
    // Swedish dates are written as YYYY-MM-DD, here in local time.
    const today = values.today ?? new Date().toLocaleDateString('sv-SE')
    const [output = path.join(root, 'demo/money-tale-demo.json'), ...rest] = positionals
    return isDay(today) && rest.length === 0 ? { today, output } : undefined
  } catch {
    return undefined
  }
}

const root = path.join(import.meta.dirname, '..')

if (import.meta.main) {
  const args = readArgs()
  if (args) {
    try {
      makeDemo(args.today, args.output)
    } catch (error) {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
    }
  } else {
    console.error('Usage: pnpm demo:seed [--today YYYY-MM-DD] [output path]')
    process.exitCode = 2
  }
}
