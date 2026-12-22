export type ParsedRate = { ok: true; rate: number } | { ok: false; reason: string }

export function parseRate(text: string): ParsedRate {
  // A rate is the only decimal number in the data, so it is read as one.
  const typed = text.replaceAll(/\s/g, '')
  if (!/^-?\d+(?:[.,]\d+)?$/.test(typed)) {
    return { ok: false, reason: 'Type a number, such as 19.5.' }
  }
  const rate = Number(typed.replace(',', '.'))
  return rate > 0 ? { ok: true, rate } : { ok: false, reason: 'A rate must be above zero.' }
}

export const mainRateReason = (main: string) =>
  `${main} is the main currency, so its rate is always 1.`
