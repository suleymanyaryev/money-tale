/** The built-in units, by their fixed ids, which are also their names. `factor` is to the base of the kind. */
export const measures = {
  kg: { kind: 'mass', factor: 1 },
  g: { kind: 'mass', factor: 0.001 },
  l: { kind: 'volume', factor: 1 },
  ml: { kind: 'volume', factor: 0.001 },
  m: { kind: 'length', factor: 1 },
  m2: { kind: 'area', factor: 1 },
} as const

/** Any other unit is a counted one. */
export const isMeasure = (unitId: string) => Object.hasOwn(measures, unitId)

/** Undefined for a name the quick line can read. Anything else would end the unit there, or read as a number, a size or a field. */
export const whyNotUnitName = (name: string) =>
  /^\p{L}[^\s;:()]*$/u.test(name)
    ? undefined
    : 'A unit name is one word that starts with a letter, such as pack.'

export type ParsedQuantity = { ok: true; thousandths: number } | { ok: false; reason: string }

/** Reads typed text into whole thousandths from its digits, never by multiplying a decimal number. */
export function parseQuantity(text: string): ParsedQuantity {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(text)
  if (!match) {
    return { ok: false, reason: 'Type a number, such as 1.21.' }
  }
  const [, whole, fraction = ''] = match
  if (fraction.length > 3) {
    return { ok: false, reason: 'Use at most 3 decimals.' }
  }
  const thousandths = Number(whole + fraction.padEnd(3, '0'))
  if (!Number.isSafeInteger(thousandths)) {
    return { ok: false, reason: 'That quantity is too large.' }
  }
  return thousandths > 0
    ? { ok: true, thousandths }
    : { ok: false, reason: 'Type a quantity above zero.' }
}

/** What parseQuantity reads back to the same quantity. */
export const formatQuantity = (thousandths: number) => String(thousandths / 1000)

/** Rounded to whole minor units, for showing only. `minor` is unsigned. */
export const pricePerUnit = (minor: number, thousandths: number) =>
  Math.round((minor * 1000) / thousandths)

/** Whole minor units, with a half going away from zero. `price` is unsigned and for one unit. */
export const amountOfPrice = (price: number, thousandths: number) =>
  Number((BigInt(price) * BigInt(thousandths) + 500n) / 1000n)

/** `pack (3 kg)`, as the quick line writes it. Empty with no unit. */
export function unitText(
  {
    unitId,
    sizeQuantity,
    sizeUnitId,
  }: { unitId: string | null; sizeQuantity: number | null; sizeUnitId: string | null },
  units: { id: string; name: string }[],
) {
  const nameOf = (wanted: string | null) => units.find(({ id }) => id === wanted)?.name
  const size = sizeQuantity && `(${formatQuantity(sizeQuantity)} ${nameOf(sizeUnitId)})`
  return [nameOf(unitId), size].filter(Boolean).join(' ')
}
