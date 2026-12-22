/** The built-in units, by their fixed ids, which are also their names. `factor` is to the base of the kind. */
export const measures = {
  kg: { kind: 'mass', factor: 1 },
  g: { kind: 'mass', factor: 0.001 },
  l: { kind: 'volume', factor: 1 },
  ml: { kind: 'volume', factor: 0.001 },
  m: { kind: 'length', factor: 1 },
  m2: { kind: 'area', factor: 1 },
} as const

export interface Unit {
  id: string
  name: string
}

export interface UnitAndSize {
  unitId: string | null
  /** What is inside one counted unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity: number | null
  sizeUnitId: string | null
}

export interface Quantity extends UnitAndSize {
  /** Whole thousandths of the unit. */
  quantity: number
}

/** With no quantity, the unit and size may still wait for one. */
export interface QuantityOrNone extends UnitAndSize {
  /** Whole thousandths of the unit. */
  quantity: number | null
}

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

/** Both are unsigned. A half goes up. */
export const roundedQuotient = (amount: bigint, by: bigint) =>
  Number((amount * 2n + by) / (by * 2n))

/** Rounded to whole minor units, for showing only. `minor` is unsigned. */
export const pricePerUnit = (minor: number, thousandths: number) =>
  roundedQuotient(BigInt(minor) * 1000n, BigInt(thousandths))

/** Whole minor units, with a half going away from zero. `price` is unsigned and for one unit. */
export const amountOfPrice = (price: number, thousandths: number) =>
  roundedQuotient(BigInt(price) * BigInt(thousandths), 1000n)

const baseUnits = { mass: 'kg', volume: 'l', length: 'm', area: 'm2' }

/**
 * What one unit holds, in millionths of the base of a measure or of a counted unit. Only the same
 * `of` compares.
 */
export function contentOf({ unitId, sizeQuantity, sizeUnitId }: UnitAndSize) {
  const inner = sizeUnitId ?? unitId
  const measure = inner && isMeasure(inner) ? measures[inner as keyof typeof measures] : undefined
  return {
    of: measure ? baseUnits[measure.kind] : inner,
    each: BigInt(sizeQuantity ?? 1000) * BigInt((measure?.factor ?? 1) * 1000),
  }
}

export const unitNamed = (units: Unit[], name: string) =>
  units.find((unit) => unit.name.toLowerCase() === name.toLowerCase())

const sizeExample = 'such as (40 item)'

/** One space at most between the parts. `help` says what to do about a unit that is not there. */
export function readSize(
  text: string,
  units: Unit[],
  help: string,
): { ok: true; size: Omit<UnitAndSize, 'unitId'> } | { ok: false; reason: string } {
  if (!text.endsWith(')')) {
    return { ok: false, reason: `Close the size with a ), ${sizeExample}.` }
  }
  const [, number, name] = /^\(\s?([\d.,]+)\s?(\p{L}[^\s()]*)?\s?\)$/u.exec(text) ?? []
  if (!number) {
    return { ok: false, reason: `Type a size as a number and a unit, ${sizeExample}.` }
  }
  const parsed = parseQuantity(number)
  if (!parsed.ok) {
    return parsed
  }
  if (!name) {
    return { ok: false, reason: `The size needs its own unit, ${sizeExample}.` }
  }
  const unit = unitNamed(units, name)
  return unit
    ? { ok: true, size: { sizeQuantity: parsed.thousandths, sizeUnitId: unit.id } }
    : { ok: false, reason: `No unit “${name}”. ${help}` }
}

export const whyNoSize = ({ id, name }: Unit) =>
  isMeasure(id) ? `${name} is a measure, and only a counted unit has a size.` : undefined

/** `pack (3 kg)`, as the quick line writes it. Empty with no unit. */
export function unitText({ unitId, sizeQuantity, sizeUnitId }: UnitAndSize, units: Unit[]) {
  const nameOf = (wanted: string | null) => units.find(({ id }) => id === wanted)?.name
  const size = sizeQuantity && `(${formatQuantity(sizeQuantity)} ${nameOf(sizeUnitId)})`
  return [nameOf(unitId), size].filter(Boolean).join(' ')
}
