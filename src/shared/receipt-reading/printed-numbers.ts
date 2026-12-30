/** `1 234 567` or `1'234`. Elsewhere a space ends a number. */
const spacedThousands = /(?<![\d.,])\d{1,3}(?:[\s'’]\d{3})+(?!\d)/g
const printedNumber = /(?:(?<!\p{L})[.,])?\d+(?:[.,]\d+)*/gu

/** The digits before and after the decimal mark. */
function split(number: string, loneIsThousands: boolean) {
  const marks = number.match(/[.,]/g) ?? []
  const last = marks.at(-1)
  if (!last) {
    return { whole: number, fraction: '' }
  }
  const at = number.lastIndexOf(last)
  const fraction = number.slice(at + 1)
  const repeated = marks.length > 1 && marks.every((mark) => mark === last)
  // Money is printed with two decimals or none, and a weight with three.
  const thousands = loneIsThousands && /^[1-9]\d{0,2}[.,]\d{3}$/.test(number)
  return repeated || thousands
    ? { whole: number, fraction: '' }
    : { whole: number.slice(0, at), fraction }
}

function readPrinted(printed: string, decimals: number, loneIsThousands: boolean) {
  const joined = printed.replaceAll(spacedThousands, (number) => number.replaceAll(/\D/g, ''))
  const [number, ...others] = joined.match(printedNumber) ?? []
  // Of two numbers, such as "2 x 35.40", none is surely the one that was asked for.
  if (!number || others.length > 0) {
    return null
  }
  const { whole, fraction } = split(number, loneIsThousands)
  const kept = fraction.slice(0, decimals).padEnd(decimals, '0')
  const roundUp = Number(fraction[decimals] ?? 0) >= 5 ? 1 : 0
  const value = Number(whole.replaceAll(/\D/g, '') + kept) + roundUp
  if (!Number.isSafeInteger(value)) {
    return null
  }
  // 0 - value, because -0 would not equal 0 when two amounts are compared.
  return /[-−–]/.test(printed) ? 0 - value : value
}

/** Whole minor units, below zero with a printed minus. Null when the text holds no amount. Every currency has two decimals. */
export const readPrintedAmount = (printed: string) => readPrinted(printed, 2, true)

/** Whole thousandths, below zero with a printed minus. Null when the text holds no quantity. */
export const readPrintedQuantity = (printed: string) => readPrinted(printed, 3, false)
