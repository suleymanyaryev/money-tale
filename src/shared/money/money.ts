import { currencies, type CurrencyCode } from './currencies'

const decimalsOf = (code: CurrencyCode) =>
  currencies.find((currency) => currency.code === code)!.decimals

export type ParsedAmount = { ok: true; minor: number } | { ok: false; reason: string }

/** Reads typed text into whole minor units from its digits, never by multiplying a decimal number. */
export function parseAmount(text: string, code: CurrencyCode): ParsedAmount {
  const decimals = decimalsOf(code)
  const typed = text.replaceAll(/\s/g, '')
  if (typed === '') {
    return { ok: true, minor: 0 }
  }

  const match = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(typed)
  if (!match) {
    return { ok: false, reason: 'Type a number, such as 1840.50.' }
  }
  const [, minus, whole, fraction = ''] = match
  if (fraction.length > decimals) {
    return { ok: false, reason: `Use at most ${decimals} decimals.` }
  }

  const minor = Number(whole + fraction.padEnd(decimals, '0'))
  if (!Number.isSafeInteger(minor)) {
    return { ok: false, reason: 'That amount is too large.' }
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

/** For a text field: what parseAmount reads back to the same amount. */
export function editableAmount(minor: number, code: CurrencyCode) {
  const { negative, whole, fraction } = split(minor, code)
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

/**
 * Minor units times a rate, rounded to whole units with a half going away from zero.
 * It works on the digits of the rate as typed: 100 * 1.005 in floating point is 100.49999999999999.
 */
export function convertMinor(minor: number, rate: number) {
  const [mantissa = '', exponent = '0'] = String(rate).split('e', 2)
  const [whole, fraction = ''] = mantissa.split('.', 2)
  const scale = fraction.length - Number(exponent)
  const product = BigInt(Math.abs(minor)) * BigInt(whole + fraction)
  const rounded =
    scale > 0
      ? (product * 2n + 10n ** BigInt(scale)) / (2n * 10n ** BigInt(scale))
      : product * 10n ** BigInt(-scale)
  // 0 - n, because -0 would not equal 0 when two amounts are compared.
  return minor < 0 ? 0 - Number(rounded) : Number(rounded)
}

/** What one unit of the original currency cost in the paid one, for showing only: it is rounded to six digits. */
export function impliedRate(
  paid: number,
  paidIn: CurrencyCode,
  original: number,
  originalIn: CurrencyCode,
) {
  const rate = (paid / original) * 10 ** (decimalsOf(originalIn) - decimalsOf(paidIn))
  return Number(rate.toPrecision(6))
}
