import { describe, expect, it } from 'vitest'
import {
  amountOfPrice,
  formatQuantity,
  isMeasure,
  measures,
  parseQuantity,
  pricePerUnit,
} from './quantity'

describe('measures', () => {
  it('are the six built-in units, each with its kind and its factor to the base of the kind', () => {
    expect(measures).toEqual({
      kg: { kind: 'mass', factor: 1 },
      g: { kind: 'mass', factor: 0.001 },
      l: { kind: 'volume', factor: 1 },
      ml: { kind: 'volume', factor: 0.001 },
      m: { kind: 'length', factor: 1 },
      m2: { kind: 'area', factor: 1 },
    })
  })

  it('are told from counted units by their id', () => {
    expect(isMeasure('kg')).toBe(true)
    expect(isMeasure('m2')).toBe(true)
    expect(isMeasure('0b9f-pack')).toBe(false)
    expect(isMeasure('toString')).toBe(false)
  })
})

describe('reading a quantity', () => {
  it.each([
    ['2', 2000],
    ['1.21', 1210],
    ['1,21', 1210],
    ['0.5', 500],
    ['0.001', 1],
    // 4.035 * 1000 is 4034.9999999999995 in floating point.
    ['4.035', 4035],
    ['1000000', 1_000_000_000],
  ])('reads %s as whole thousandths', (text, thousandths) => {
    expect(parseQuantity(text)).toEqual({ ok: true, thousandths })
  })

  it.each([
    ['1.2345', 'Use at most 3 decimals.'],
    ['0', 'Type a quantity above zero.'],
    ['0.000', 'Type a quantity above zero.'],
    ['', 'Type a number, such as 1.21.'],
    ['1.', 'Type a number, such as 1.21.'],
    ['1.2.3', 'Type a number, such as 1.21.'],
    ['-2', 'Type a number, such as 1.21.'],
    ['99999999999999', 'That quantity is too large.'],
  ])('refuses "%s" with the reason', (text, reason) => {
    expect(parseQuantity(text)).toEqual({ ok: false, reason })
  })
})

describe('writing a quantity', () => {
  it.each([
    [2000, '2'],
    [1210, '1.21'],
    [500, '0.5'],
    [1, '0.001'],
    [10_050, '10.05'],
    [1_234_000, '1234'],
  ])('writes %i thousandths as %s, with no trailing zeros', (thousandths, text) => {
    expect(formatQuantity(thousandths)).toBe(text)
  })
})

describe('the price per unit', () => {
  it.each([
    [1164, 1210, 962],
    [30_000, 2000, 15_000],
    // 0.125 rounds away from zero.
    [25, 2000, 13],
    [100, 3000, 33],
  ])('of %i minor units for %i thousandths is %i', (minor, thousandths, price) => {
    expect(pricePerUnit(minor, thousandths)).toBe(price)
  })
})

describe('the amount from a price per unit', () => {
  it.each([
    [962, 1210, 1164],
    [15_000, 2000, 30_000],
    // Halves go away from zero: 0.5, 1.5 and 100.5.
    [1, 500, 1],
    [3, 500, 2],
    [100, 1005, 101],
    [1, 499, 0],
    [1, 1, 0],
    [999, 1, 1],
    // Above what a floating point number multiplies exactly.
    [123_456_789_012, 1_000_001, 123_456_912_468_789],
    [9_007_199_254_741, 1500, 13_510_798_882_112],
  ])('of %i minor units for %i thousandths is %i', (price, thousandths, minor) => {
    expect(amountOfPrice(price, thousandths)).toBe(minor)
  })
})
