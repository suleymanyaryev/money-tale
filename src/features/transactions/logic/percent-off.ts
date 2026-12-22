import { convertMinor } from '@/shared/money/money'

/** The number of a percent such as `12,5%`, with a decimal point. */
export const readPercent = (text: string) =>
  /^(\d+(?:[.,]\d+)?)\s*%$/.exec(text)?.[1]?.replace(',', '.')

/** `percent` is the number as typed, with a decimal point. Half a minor unit goes away from zero. */
export function takePercentOff(
  minor: number,
  percent: string,
): { ok: true; minor: number } | { ok: false; reason: string } {
  if (Number(percent) <= 0 || Number(percent) >= 100) {
    return { ok: false, reason: 'Type a percent above 0 and below 100.' }
  }
  const [whole, fraction = ''] = percent.split('.', 2)
  const left = 10 ** (fraction.length + 2) - Number(whole! + fraction)
  // Built from the digits, because 1 - 12.1 / 100 in floating point is not exactly 0.879.
  const paid = convertMinor(minor, Number(`${left}e-${fraction.length + 2}`))
  return paid > 0 && paid < minor
    ? { ok: true, minor: paid }
    : { ok: false, reason: 'The amount is too small for this percent.' }
}
