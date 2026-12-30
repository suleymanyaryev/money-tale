import { currencies, type CurrencyCode } from './currencies'

const decimalsOf = (code: CurrencyCode) =>
  currencies.find((currency) => currency.code === code)!.decimals

export type ParsedAmount = { ok: true; minor: number } | { ok: false; reason: string }

/**
 * A typed number without a sign: its whole part and its decimals. A comma before exactly three
 * digits groups thousands. Any other comma is the decimal mark, as a dot always is.
 */
export const numberPattern = String.raw`([1-9]\d{0,2}(?:,\d{3})+|\d+)(?:[.,](\d+))?`

// A copied amount has the minus sign that formatAmount writes.
const signedNumber = new RegExp(`^([-−]?)${numberPattern}$`)

/** Reads typed text into whole minor units from its digits, never by multiplying a decimal number. */
export function parseAmount(text: string, code: CurrencyCode): ParsedAmount {
  const decimals = decimalsOf(code)
  const typed = text.replaceAll(/\s/g, '')
  if (typed === '') {
    return { ok: true, minor: 0 }
  }

  const match = signedNumber.exec(typed)
  if (!match) {
    return { ok: false, reason: 'not a number, such as 1840.50' }
  }
  const [, minus, whole, fraction = ''] = match
  if (fraction.length > decimals) {
    return { ok: false, reason: `at most ${decimals} decimals` }
  }

  const minor = Number(whole!.replaceAll(',', '') + fraction.padEnd(decimals, '0'))
  if (!Number.isSafeInteger(minor)) {
    return { ok: false, reason: 'too large' }
  }
  // 0 - minor, because -0 would not equal 0 when two amounts are compared.
  return { ok: true, minor: minus ? 0 - minor : minor }
}

function split(minor: number, code: CurrencyCode) {
  const decimals = decimalsOf(code)
  const unit = 10 ** decimals
  const absolute = Math.abs(minor)
  return {
    negative: minor < 0,
    whole: Math.floor(absolute / unit),
    fraction: String(absolute % unit).padStart(decimals, '0'),
  }
}

export function formatAmount(minor: number, code: CurrencyCode) {
  const { negative, whole, fraction } = split(minor, code)
  return `${negative ? '−' : ''}${whole.toLocaleString('en-US')}.${fraction}`
}

/** Rounded to whole units with a half going away from zero, and with no sign on a nought. */
export function formatWhole(minor: number, code: CurrencyCode) {
  const whole = Math.round(Math.abs(minor) / 10 ** decimalsOf(code))
  return `${minor < 0 && whole > 0 ? '−' : ''}${whole.toLocaleString('en-US')}`
}

/** In thousands or millions, such as `1.5K`, for the axis of a chart. */
export function formatShort(minor: number, code: CurrencyCode) {
  const short = (Math.abs(minor) / 10 ** decimalsOf(code)).toLocaleString('en-US', {
    notation: 'compact',
  })
  return `${minor < 0 ? '−' : ''}${short}`
}

/** For a text field: what parseAmount reads back to the same amount. */
export function editableAmount(minor: number, code: CurrencyCode) {
  const { negative, whole, fraction } = split(minor, code)
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

/** The rate as `digits` / 10 ** `scale`, from its digits as typed. */
function digitsOf(rate: number) {
  const [mantissa = '', exponent = '0'] = String(rate).split('e', 2)
  const [whole, fraction = ''] = mantissa.split('.', 2)
  return { digits: BigInt(whole + fraction), scale: fraction.length - Number(exponent) }
}

/**
 * Minor units times a rate, rounded to whole units with a half going away from zero.
 * It works on the digits of the rate as typed: 100 * 1.005 in floating point is 100.49999999999999.
 */
export function convertMinor(minor: number, rate: number) {
  const { digits, scale } = digitsOf(rate)
  const product = BigInt(Math.abs(minor)) * digits
  const rounded =
    scale > 0
      ? (product * 2n + 10n ** BigInt(scale)) / (2n * 10n ** BigInt(scale))
      : product * 10n ** BigInt(-scale)
  // 0 - n, because -0 would not equal 0 when two amounts are compared.
  return minor < 0 ? 0 - Number(rounded) : Number(rounded)
}

/** Unsigned minor units divided by a rate, rounded as `convertMinor` rounds. */
export function divideMinor(minor: number, rate: number) {
  const { digits, scale } = digitsOf(rate)
  const dividend = BigInt(minor) * 10n ** BigInt(Math.max(scale, 0))
  const divisor = digits * 10n ** BigInt(Math.max(-scale, 0))
  return Number((dividend * 2n + divisor) / (2n * divisor))
}

/** What one unit of the original currency cost in the paid one, to six digits. Not a typed rate: amounts are rounded. */
export function impliedRate(
  paid: number,
  paidIn: CurrencyCode,
  original: number,
  originalIn: CurrencyCode,
) {
  const rate = (paid / original) * 10 ** (decimalsOf(originalIn) - decimalsOf(paidIn))
  return Number(rate.toPrecision(6))
}
