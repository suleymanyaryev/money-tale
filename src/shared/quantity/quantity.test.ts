import { describe, expect, it } from 'vitest'
import {
  amountOfPrice,
  comparePrices,
  contentOf,
  exactPrice,
  formatQuantity,
  isMeasure,
  measures,
  parseQuantity,
  pricePerUnit,
  quantityText,
  roundedPrice,
  shownPer,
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
    ['1.2345', 'at most 3 decimals'],
    ['0', 'must be above zero'],
    ['0.000', 'must be above zero'],
    ['', 'not a number, such as 1.21'],
    ['1.', 'not a number, such as 1.21'],
    ['1.2.3', 'not a number, such as 1.21'],
    ['-2', 'not a number, such as 1.21'],
    ['99999999999999', 'too large'],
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

const noSize = { sizeQuantity: null, sizeUnitId: null }
const packOf40 = { unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'item' }
const halfLitreBottle = { unitId: 'bottle', sizeQuantity: 500, sizeUnitId: 'l' }
const grams = { unitId: 'g', ...noSize }
const packs = { unitId: 'pack', ...noSize }
const noUnit = { unitId: null, ...noSize }

describe('the comparable unit', () => {
  it.each([
    ['a measure', grams, 'kg'],
    ['a size in a measure', halfLitreBottle, 'l'],
    ['a size in a counted unit', packOf40, 'item'],
    ['a counted unit with no size', packs, 'pack'],
    ['no unit', noUnit, null],
  ])('of %s', (_name, unit, of) => {
    expect(contentOf(unit).of).toBe(of)
  })
})

describe('the unit a price is shown per', () => {
  it('is the base of the kind for a measure', () => {
    expect(shownPer(grams)).toEqual({ unitId: 'kg', ...noSize })
  })

  it.each([
    ['a counted unit with its size', packOf40],
    ['a counted unit with no size', packs],
    ['no unit', noUnit],
  ])('is the same for %s', (_name, unit) => {
    expect(shownPer(unit)).toEqual(unit)
  })
})

describe('the price of a paid amount', () => {
  it.each([
    ['2 packs of 40 items', 30_000, { quantity: 2000, ...packOf40 }, 375],
    ['4 bottles of 0.5 l', 2000, { quantity: 4000, ...halfLitreBottle }, 1000],
    ['500 g', 300, { quantity: 500_000, ...grams }, 600],
    ['2 with no unit', 600, { quantity: 2000, ...noUnit }, 300],
    ['2 packs, where a half goes up', 101, { quantity: 2000, ...packs }, 51],
  ])('for %s is per one comparable unit', (_name, paid, bought, price) => {
    expect(roundedPrice(exactPrice(paid, bought))).toBe(price)
  })

  it('is per another unit when asked', () => {
    const price = exactPrice(30_000, { quantity: 2000, ...packOf40 })

    expect(roundedPrice(price, shownPer(packOf40))).toBe(15_000)
    expect(roundedPrice(price, { ...packOf40, sizeQuantity: 56_000 })).toBe(21_000)
  })
})

describe('comparing two prices', () => {
  const third = exactPrice(1000, { quantity: 3000, ...packs })
  const rounded = exactPrice(333, { quantity: 1000, ...packs })

  it('tells apart prices that round the same', () => {
    expect(roundedPrice(third)).toBe(roundedPrice(rounded))
    expect(comparePrices(third, rounded)).toBeGreaterThan(0)
    expect(comparePrices(rounded, third)).toBeLessThan(0)
  })

  it('finds the same price in another quantity and unit equal', () => {
    const halfKilo = exactPrice(300, { quantity: 500_000, ...grams })
    const twoKilos = exactPrice(1200, { quantity: 2000, unitId: 'kg', ...noSize })

    expect(comparePrices(halfKilo, twoKilos)).toBe(0)
  })
})

describe('the text of a quantity', () => {
  const units = ['pack', 'item'].map((name) => ({ id: name, name }))

  it.each([
    [
      'with a size',
      { quantity: 2000, unitId: 'pack', sizeQuantity: 40_000, sizeUnitId: 'item' },
      '2 pack (40 item)',
    ],
    [
      'with no unit',
      { quantity: 1210, unitId: null, sizeQuantity: null, sizeUnitId: null },
      '1.21',
    ],
    [
      'with no quantity',
      { quantity: null, unitId: 'pack', sizeQuantity: null, sizeUnitId: null },
      '',
    ],
  ])('is as the quick line writes it %s', (_name, quantity, text) => {
    expect(quantityText(quantity, units)).toBe(text)
  })
})
