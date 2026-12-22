import {
  parseQuantity,
  readSize,
  unitNamed,
  whyNoSize,
  type Quantity,
  type Unit,
  type UnitAndSize,
} from '@/shared/quantity/quantity'

export interface Word {
  text: string
  start: number
  end: number
}

interface QuantityWords {
  /** How many of the words it takes. */
  length: number
  reading: { ok: true; value: Quantity } | { ok: false; reason: string }
  /** The unit name after the number or in the size, which the suggestions are for. */
  typing?: Word
}

export const pickUnitHelp = 'Pick one, or choose Create unit …'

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
    return refused(`No unit “${glued}”. ${pickUnitHelp}`)
  }
  let read: Omit<UnitAndSize, 'unitId'> = { sizeQuantity: null, sizeUnitId: null }
  if (size.length > 0) {
    if (!unit) {
      return refused(`A size needs a unit before it, such as x2 pack (40 item).`)
    }
    const noSize = whyNoSize(unit)
    if (noSize) {
      return refused(noSize)
    }
    const sizeReading = readSize(size.text, units, pickUnitHelp)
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

/** The unit at the end of a size that is not closed yet, with or without its bracket. */
export const typedSizeUnit = (text: string) =>
  /^[\d.,]+\s?(\p{L}[^\s()]*)$/u.exec(text.replace(/^\s*\(?\s?/, ''))?.[1]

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
  const unit = typedSizeUnit(text)
  const { end } = own.at(-1)!
  return {
    length: own.length,
    text,
    typing: unit ? { text: unit, start: end - unit.length, end } : undefined,
  }
}
