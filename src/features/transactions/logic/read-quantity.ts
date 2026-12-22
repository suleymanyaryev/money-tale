import { isMeasure, parseQuantity } from '@/shared/quantity/quantity'

export interface Word {
  text: string
  start: number
  end: number
}

interface Unit {
  id: string
  name: string
}

export interface Quantity {
  /** Whole thousandths of the unit. */
  quantity: number
  unitId: string | null
  /** What is inside one counted unit, in whole thousandths of `sizeUnitId`. */
  sizeQuantity: number | null
  sizeUnitId: string | null
}

type Size = Pick<Quantity, 'sizeQuantity' | 'sizeUnitId'>

interface QuantityWords {
  /** How many of the words it takes. */
  length: number
  reading: { ok: true; value: Quantity } | { ok: false; reason: string }
  /** The unit name after the number or in the size, which the suggestions are for. */
  typing?: Word
}

export const pickUnit = 'Pick one, or choose Create unit …'
const sizeExample = 'such as (40 item)'

const unitNamed = (units: Unit[], name: string) =>
  units.find((unit) => unit.name.toLowerCase() === name.toLowerCase())

/** Reads what starts with `x` and a number. A next word that is no unit is left to be read as before. */
export function readQuantity(words: Word[], units: Unit[]): QuantityWords {
  const head = words[0]!
  const number = /^[\d.,]+/.exec(head.text.slice(1))![0]
  const glued = head.text.slice(1 + number.length)
  const unitWord = glued ? { ...head, text: glued, start: head.end - glued.length } : words[1]
  const unit = unitWord && unitNamed(units, unitWord.text)
  const beforeSize = unit && !glued ? 2 : 1
  const size = sizeText(words.slice(beforeSize))
  const length = beforeSize + size.length
  const typing = size.length > 0 ? size.typing : unitWord
  const refused = (reason: string) => ({ length, reading: { ok: false as const, reason }, typing })

  const parsed = parseQuantity(number)
  if (!parsed.ok) {
    return refused(parsed.reason)
  }
  if (glued && !unit) {
    return refused(`No unit “${glued}”. ${pickUnit}`)
  }
  let read: Size = { sizeQuantity: null, sizeUnitId: null }
  if (size.length > 0) {
    if (!unit) {
      return refused(`A size needs a unit before it, such as x2 pack (40 item).`)
    }
    if (isMeasure(unit.id)) {
      return refused(`${unit.name} is a measure, and only a counted unit has a size.`)
    }
    const sizeReading = readSize(size.text, units)
    if (!sizeReading.ok) {
      return refused(sizeReading.reason)
    }
    read = sizeReading.size
  }
  return {
    length,
    reading: {
      ok: true,
      value: { quantity: parsed.thousandths, unitId: unit?.id ?? null, ...read },
    },
    typing,
  }
}

/** The words of the bracket that `words` start with, up to the one that closes it. */
function sizeText(words: Word[]): { length: number; text: string; typing?: Word } {
  if (!words[0]?.text.startsWith('(')) {
    return { length: 0, text: '' }
  }
  const noteAt = words.findIndex(({ text }) => text === ';')
  const line = noteAt === -1 ? words : words.slice(0, noteAt)
  const closedAt = line.findIndex(({ text }) => text.endsWith(')'))
  const own = closedAt === -1 ? line : line.slice(0, closedAt + 1)
  const text = own.map((word) => word.text).join(' ')
  const unit = /^\(\s?[\d.,]+\s?(\p{L}[^\s()]*)$/u.exec(text)?.[1]
  const { end } = own.at(-1)!
  return {
    length: own.length,
    text,
    typing: unit ? { text: unit, start: end - unit.length, end } : undefined,
  }
}

export function readSize(
  text: string,
  units: Unit[],
): { ok: true; size: Size } | { ok: false; reason: string } {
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
    : { ok: false, reason: `No unit “${name}”. ${pickUnit}` }
}
