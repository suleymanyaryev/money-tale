import { describe, expect, it } from 'vitest'
import { readPrintedAmount, readPrintedQuantity } from './printed-numbers'

const noBreakSpace = String.fromCodePoint(0xa0)
const narrowNoBreakSpace = String.fromCodePoint(0x20_2f)

describe('a printed amount, in minor units', () => {
  it.each([
    ['12', 1200],
    ['70.80', 7080],
    ['70,80', 7080],
    ['70,8', 7080],
    ['.50', 50],
    // 1.005 * 100 is 100.49999999999999 in floating point.
    ['1.0050', 101],
    ['8.29', 829],
  ])('reads %s', (printed, minor) => {
    expect(readPrintedAmount(printed)).toBe(minor)
  })

  it.each([
    ['1 234,50', 123_450],
    [`1${noBreakSpace}234,50`, 123_450],
    [`1${narrowNoBreakSpace}234.50`, 123_450],
    ["1'234.50", 123_450],
    ['1,234.50', 123_450],
    ['1.234,50', 123_450],
    ['1.234.567', 123_456_700],
    ['1,234,567.89', 123_456_789],
    ['12 345 678', 1_234_567_800],
  ])('reads the thousands of %s', (printed, minor) => {
    expect(readPrintedAmount(printed)).toBe(minor)
  })

  it('reads a lone separator with three digits after it as thousands', () => {
    expect(readPrintedAmount('1,234')).toBe(123_400)
    expect(readPrintedAmount('1.234')).toBe(123_400)
    expect(readPrintedAmount('0,456')).toBe(46)
  })

  it.each([
    ['-3,90', -390],
    ['- 3,90', -390],
    ['3,90-', -390],
    ['−3,90', -390],
    ['–3,90', -390],
    ['0,00-', 0],
  ])('reads the minus of %s', (printed, minor) => {
    expect(readPrintedAmount(printed)).toBe(minor)
  })

  it.each([
    ['70.80 m.', 7080],
    ['m. 70.80', 7080],
    ['TMT70.80', 7080],
    ['=70,80 B', 7080],
    ['1 234,50 man.', 123_450],
    ['ARZANLADYŞ -3,90 TMT', -390],
  ])('reads the number in %s', (printed, minor) => {
    expect(readPrintedAmount(printed)).toBe(minor)
  })

  it.each(['', 'TMT', '-', '2 x 35.40', '1,5 120', '99999999999999999'])(
    'reads no amount in "%s"',
    (printed) => {
      expect(readPrintedAmount(printed)).toBeNull()
    },
  )
})

describe('a printed quantity, in thousandths', () => {
  it.each([
    ['2', 2000],
    ['0,456', 456],
    ['1.5', 1500],
    ['1,234', 1234],
    ['1.234', 1234],
    ['1 234', 1_234_000],
    ['1,234.5', 1_234_500],
    ['0,456 кг', 456],
    ['x2', 2000],
    ['2 şt.', 2000],
    ['1-', -1000],
  ])('reads %s', (printed, thousandths) => {
    expect(readPrintedQuantity(printed)).toBe(thousandths)
  })

  it.each(['', 'şt', '2 x 0,5'])('reads no quantity in "%s"', (printed) => {
    expect(readPrintedQuantity(printed)).toBeNull()
  })
})
