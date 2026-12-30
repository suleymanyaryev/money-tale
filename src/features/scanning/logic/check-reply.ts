import { readCalendarDate } from '@/shared/date/calendar-date'
import { readPrintedAmount } from '@/shared/receipt-reading/printed-numbers'
import type { Reading } from '@/shared/receipt-reading/reading'

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isTextOrNull = (value: unknown) => value === null || typeof value === 'string'
const isTextList = (value: unknown) =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')

function faultOfText(value: unknown, name: string) {
  return isTextOrNull(value) ? undefined : `"${name}" must be a string or null.`
}

function faultOfAmount(value: unknown, name: string) {
  return typeof value === 'string' && readPrintedAmount(value) === null
    ? `"${name}" is "${value}", which is not an amount.`
    : faultOfText(value, name)
}

function faultOfDate(value: unknown) {
  return value === null || (typeof value === 'string' && readCalendarDate(value))
    ? undefined
    : '"date" must be a date as YYYY-MM-DD, or null.'
}

const faultOfList = (value: unknown, name: string) =>
  isTextList(value) ? undefined : `"${name}" must be a list of strings.`

function faultOfSuggestion(value: unknown, name: string) {
  const fits =
    value === null ||
    (isObject(value) &&
      [value.item, value.product, value.category].every((part) => isTextOrNull(part)))
  return fits
    ? undefined
    : `"${name}" must be null or an object with item, product and category, each a string or null.`
}

function faultOfLine(line: unknown, name: string) {
  if (!isObject(line)) {
    return `"${name}" must be an object.`
  }
  if (typeof line.printed_text !== 'string' || line.printed_text === '') {
    return `"${name}.printed_text" must be a string that is not empty.`
  }
  if (typeof line.amount !== 'string') {
    return `"${name}.amount" must be a string, as printed.`
  }
  return (
    faultOfAmount(line.amount, `${name}.amount`) ??
    faultOfText(line.quantity, `${name}.quantity`) ??
    faultOfText(line.unit, `${name}.unit`) ??
    faultOfText(line.size, `${name}.size`) ??
    faultOfAmount(line.unit_price, `${name}.unit_price`) ??
    faultOfAmount(line.discount, `${name}.discount`) ??
    faultOfText(line.price_before_discount, `${name}.price_before_discount`) ??
    faultOfList(line.unsure, `${name}.unsure`) ??
    faultOfSuggestion(line.suggestion, `${name}.suggestion`)
  )
}

function faultOfLines(lines: unknown) {
  return Array.isArray(lines)
    ? lines
        .map((line, index) => faultOfLine(line, `lines[${index}]`))
        .find((fault) => fault !== undefined)
    : '"lines" must be a list.'
}

const faultOf = (reply: Fields) =>
  faultOfText(reply.shop, 'shop') ??
  faultOfDate(reply.date) ??
  faultOfAmount(reply.total, 'total') ??
  // Only shown, as printed.
  faultOfText(reply.receipt_discount, 'receipt_discount') ??
  faultOfList(reply.unplaced, 'unplaced') ??
  faultOfList(reply.unsure, 'unsure') ??
  faultOfLines(reply.lines)

/** The reading in a reply, or its first fault, in words that the model can act on. */
export function checkReply(
  text: string,
): { ok: true; reading: Reading } | { ok: false; reason: string } {
  const json = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()
  if (json === '') {
    return { ok: false, reason: 'The reply is empty.' }
  }
  let reply: unknown
  try {
    reply = JSON.parse(json)
  } catch {
    return { ok: false, reason: 'The reply is not JSON.' }
  }
  if (!isObject(reply)) {
    return { ok: false, reason: 'The reply is not a JSON object.' }
  }
  const reason = faultOf(reply)
  return reason === undefined
    ? { ok: true, reading: reply as unknown as Reading }
    : { ok: false, reason }
}
